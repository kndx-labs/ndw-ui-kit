export const NDWU_SIZE = {
  S: 'S',
  L: 'L',
  XL: 'XL',
  XXL: 'XXL',
} as const;

export const NDWU_OPTION_VARIANT = {
  DEFAULT: 'default',
  DANGER: 'danger',
} as const;

export type NdwuValues<T> = T[keyof T];
export type NdwuSize = NdwuValues<typeof NDWU_SIZE>;
export type NdwuOptionVariant = NdwuValues<typeof NDWU_OPTION_VARIANT>;

export interface NdwuOption {
  value: string | number;
  label: string;
  secondaryText?: string;
  variant?: NdwuOptionVariant;
  disabled?: boolean;
  hidden?: boolean;
  groupId?: string;
}

export interface NdwuOptionGroup {
  id: string;
  label: string;
}

// String keys of T whose property type extends R.
export type NdwuOptionFieldKey<T, R> = Extract<
  keyof { [K in keyof T as T[K] extends R ? K : never]: unknown },
  string
>;

// For some item type T, a selector can be either:
export type NdwuOptionFieldSelector<T, R> =
  // - a key whose property type matches R
  | NdwuOptionFieldKey<T, R>
  // - a function that computes the value, like (item) => item.id
  | ((item: T) => R);

export interface NdwuOptionAdapter<T> {
  value: NdwuOptionFieldSelector<T, string | number>;
  label: NdwuOptionFieldSelector<T, string>;
  secondaryText?: NdwuOptionFieldSelector<T, string | null | undefined>;
  variant?: NdwuOptionFieldSelector<T, NdwuOptionVariant | null | undefined>;
  disabled?: NdwuOptionFieldSelector<T, boolean | null | undefined>;
  hidden?: NdwuOptionFieldSelector<T, boolean | null | undefined>;
  groupId?: NdwuOptionFieldSelector<T, string | null | undefined>;
}

export interface NdwuOptionConfig<T = unknown> {
  optionAdapter?: NdwuOptionAdapter<T>;
}

export type NdwuTheme = 'light' | 'dark';

export type NdwuHelperMessageStatus = 'error' | 'success' | 'warning' | 'default';

export interface NdwuPasswordStrengthHintTexts {
  default?: string;
  weak?: string;
  average?: string;
  strong?: string;
}
