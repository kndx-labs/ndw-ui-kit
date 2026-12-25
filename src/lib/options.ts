import {InjectionToken, isDevMode} from '@angular/core';
import type {NdwuOption, NdwuOptionAdapter, NdwuOptionConfig, NdwuOptionFieldSelector} from './shared.types';

export const NDWU_OPTION_CONFIG = new InjectionToken<NdwuOptionConfig<unknown> | null>(
  'NDWU_OPTION_CONFIG',
  {factory: () => null},
);

export const NDWU_DEFAULT_OPTION_ADAPTER: NdwuOptionAdapter<NdwuOption> = {
  value: 'value',
  label: 'label',
  secondaryText: 'secondaryText',
  variant: 'variant',
  disabled: 'disabled',
  hidden: 'hidden',
  groupId: 'groupId',
};

/**
 * Resolves the option adapter from the resolution chain:
 *   explicit adapter > DI config > built-in identity adapter for NdwuOption.
 */
export function ndwuResolveOptionsAdapter<T>(
  explicitAdapter: NdwuOptionAdapter<T> | undefined,
  diConfig: NdwuOptionConfig<unknown> | null,
): NdwuOptionAdapter<T> {
  return explicitAdapter
    ?? (diConfig?.optionAdapter as NdwuOptionAdapter<T> | undefined)
    ?? NDWU_DEFAULT_OPTION_ADAPTER as unknown as NdwuOptionAdapter<T>;
}

function resolve<T, R>(item: T, selector: NdwuOptionFieldSelector<T, R>): R {
  if (typeof selector === 'function') {
    return selector(item);
  }

  // TypeScript can't relate T[NdwuOptionFieldKey<T, R>] to R for a generic T.
  return item[selector] as unknown as R;
}

export function ndwuNormalizeOptions<T>(
  items: readonly T[],
  adapter: NdwuOptionAdapter<T>,
): NdwuOption[] {
  const seen = new Set<unknown>();

  return items.map((item, index) => {
    const value = resolve(item, adapter.value);

    const secondaryText = adapter.secondaryText
      ? resolve(item, adapter.secondaryText) ?? undefined
      : undefined;

    const variant = adapter.variant
      ? resolve(item, adapter.variant) ?? undefined
      : undefined;

    const groupId = adapter.groupId
      ? resolve(item, adapter.groupId) ?? undefined
      : undefined;

    const label = resolve(item, adapter.label);

    if (isDevMode()) {
      if (value === null || value === undefined) {
        console.warn(
          `[ndw-ui-kit] ndwuNormalizeOptions: item at index ${index} resolved value to ${value} via adapter.`,
        );
      }

      if (label === null || label === undefined) {
        console.warn(
          `[ndw-ui-kit] ndwuNormalizeOptions: item at index ${index} resolved label to ${label} via adapter.`,
        );
      }

      if (seen.has(value)) {
        console.warn(
          `[ndw-ui-kit] ndwuNormalizeOptions: duplicate value "${value}" at index ${index}. @for tracking may break.`,
        );
      }
    }

    seen.add(value);

    const normalized: NdwuOption = {
      value,
      label: String(label),
      disabled: adapter.disabled
        ? !!resolve(item, adapter.disabled)
        : false,
      hidden: adapter.hidden
        ? !!resolve(item, adapter.hidden)
        : false,
    };

    if (secondaryText !== undefined) {
      normalized.secondaryText = secondaryText;
    }

    if (variant !== undefined) {
      normalized.variant = variant;
    }

    if (groupId !== undefined) {
      normalized.groupId = groupId;
    }

    return normalized;
  });
}

export function ndwuMapRawOptionsByValue<T>(
  items: readonly T[],
  normalized: readonly NdwuOption[],
): Map<string | number, T> {
  const rawByValue = new Map<string | number, T>();

  for (const [index, item] of items.entries()) {
    const option = normalized[index];

    if (option) {
      rawByValue.set(option.value, item);
    }
  }

  return rawByValue;
}
