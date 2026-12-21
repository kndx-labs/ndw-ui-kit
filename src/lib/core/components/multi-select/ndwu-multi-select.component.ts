import {NgTemplateOutlet} from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  type TemplateRef,
  booleanAttribute,
  computed,
  contentChild,
  effect,
  forwardRef,
  inject,
  input,
  linkedSignal,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import {
  NdwuComboboxDirective,
  NdwuComboboxInputDirective,
  NdwuComboboxPopoverBridgeDirective,
} from '@ndw-ui-kit/core/aria';
import {NdwuLocalizeIfPipe, NdwuLocalizePipe} from '@ndw-ui-kit/core/l10n';
import {NdwuPopoverTriggerDirective, ndwuCreateDropdownController} from '@ndw-ui-kit/core/popover';
import {
  type OptionRow,
  buildOptionRows,
  injectIsHandset,
  optionGroupHeaderId,
  optionRowKey,
  trackExpansionTransitions,
  uniqueId,
} from '@ndw-ui-kit/core/utils';
import {NdwuResizeObserverDirective, NdwuSizeDirective} from '../../directives';
import {NDWU_INTERACTION_FOCUS_TYPE, NdwuInteractionRegistry} from '../../services';
import {NDWU_ICON_NAME} from '../../../icon-names';
import {NDWU_SIZE, type NdwuOption, type NdwuOptionAdapter, type NdwuOptionGroup} from '../../../shared.types';
import {
  NDWU_OPTION_CONFIG,
  ndwuMapRawOptionsByValue,
  ndwuNormalizeOptions,
  ndwuResolveOptionsAdapter,
} from '../../../options';
import {NdwuButtonBaseDirective} from '../button/base/ndwu-button-base.directive';
import {NdwuCheckboxComponent} from '../checkbox/ndwu-checkbox.component';
import {NdwuDropdownPanelComponent, NdwuPanelFooterDirective, NdwuPanelHeaderDirective} from '../dropdown-panel';
import {NDWU_CONTROL, type NdwuControl} from '../field-frame/control/ndwu-control';
import {NdwuFormFieldComponent} from '../field-frame/ndwu-form-field.component';
import {NdwuIconButtonComponent} from '../button/icon-button/ndwu-icon-button.component';
import {NdwuIconComponent} from '../icon/ndwu-icon.component';
import {
  type NdwuOptionTemplateContext,
  NdwuOptionTemplateDirective,
  NdwuStyledGroupHeaderComponent,
  NdwuStyledListboxComponent,
  NdwuStyledOptionComponent,
} from '../styled-listbox';
import {
  type NdwuMultiSelectDisplayContext,
  NdwuMultiSelectDisplayDirective,
} from './ndwu-multi-select-display.directive';

const MULTI_SELECT_FOCUS_TYPE = NDWU_INTERACTION_FOCUS_TYPE.SELECT;

/**
 * Multi-select control without an Angular forms dependency. Place it inside
 * `ndwu-form-field` for correct sizing and frame styles. The frame needs its
 * own `[size]` input. The form-field reads `readonly` from this control.
 */
@Component({
  selector: 'ndwu-multi-select',
  templateUrl: './ndwu-multi-select.component.html',
  styleUrl: './ndwu-multi-select.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    NgTemplateOutlet,
    NdwuButtonBaseDirective,
    NdwuCheckboxComponent,
    NdwuLocalizeIfPipe,
    NdwuLocalizePipe,
    NdwuComboboxDirective,
    NdwuComboboxInputDirective,
    NdwuComboboxPopoverBridgeDirective,
    NdwuDropdownPanelComponent,
    NdwuIconButtonComponent,
    NdwuIconComponent,
    NdwuPanelFooterDirective,
    NdwuPanelHeaderDirective,
    NdwuPopoverTriggerDirective,
    NdwuResizeObserverDirective,
    NdwuStyledGroupHeaderComponent,
    NdwuStyledListboxComponent,
    NdwuStyledOptionComponent,
  ],
  providers: [{
    provide: NDWU_CONTROL,
    useExisting: forwardRef(() => NdwuMultiSelectComponent),
  }],
  hostDirectives: [{
    directive: NdwuSizeDirective,
    inputs: ['ndwuSize: size'],
  }],
})
export class NdwuMultiSelectComponent<T = NdwuOption> implements NdwuControl {
  protected readonly ICON_NAME = NDWU_ICON_NAME;
  protected readonly sizeSvc = inject(NdwuSizeDirective);
  protected readonly formField = inject(NdwuFormFieldComponent, {optional: true});
  protected readonly registry = inject(NdwuInteractionRegistry);
  protected readonly destroyRef = inject(DestroyRef);
  protected readonly dropdownControllerFactory = ndwuCreateDropdownController;
  protected readonly diOptionConfig = inject(NDWU_OPTION_CONFIG, {optional: true}) ?? null;

  public readonly value = input<(string | number)[]>([]);
  public readonly options = input<readonly T[]>([]);
  public readonly optionAdapter = input<NdwuOptionAdapter<T> | undefined>(undefined);
  public readonly groups = input<readonly NdwuOptionGroup[]>([]);
  public readonly localizeLabels = input(true, {transform: booleanAttribute});
  public readonly maxVisibleOptions = input<number | null>(null);
  public readonly optionTemplate = input<TemplateRef<NdwuOptionTemplateContext<T>> | null>(null);
  public readonly displayTemplate = input<TemplateRef<NdwuMultiSelectDisplayContext<T>> | null>(null);
  public readonly placeholder = input<string>('');
  public readonly sheetTitle = input<string>('');
  public readonly showSelectAll = input(true, {transform: booleanAttribute});
  public readonly selectAllLabel = input<string>('Select all');
  public readonly confirmBtnLabel = input<string>('Confirm');
  public readonly closeButtonAriaLabel = input<string>('Close');
  // eslint-disable-next-line @angular-eslint/no-input-rename
  public readonly disabledInput = input(false, {alias: 'disabled', transform: booleanAttribute});
  public readonly readonly = input(false, {transform: booleanAttribute});
  public readonly invalid = input(false, {transform: booleanAttribute});
  public readonly required = input(false, {transform: booleanAttribute});
  // eslint-disable-next-line @angular-eslint/no-input-rename
  public readonly idInput = input<string>('', {alias: 'id'});
  public readonly name = input<string>('');
  public readonly ariaLabel = input<string>('');
  public readonly ariaLabelledby = input<string | null>(null);
  public readonly ariaDescribedby = input<string | null>(null);

  public readonly valueChange = output<(string | number)[]>();
  public readonly blurred = output<void>();
  public readonly focused = signal(false);

  protected readonly currentValue = linkedSignal(
    () => this.value(),
    {
      equal: (left, right) => {
        return left.length === right.length && left.every((value, index) => value === right[index]);
      },
    },
  );

  protected readonly pendingSelection = signal<(string | number)[]>([]);
  protected readonly generatedId = uniqueId('ndwu-multi-select-');
  protected readonly isMobileViewport = injectIsHandset();
  protected readonly combobox = viewChild.required(NdwuComboboxDirective);
  protected readonly triggerResize = viewChild.required(NdwuResizeObserverDirective);
  protected readonly panelRef = viewChild<NdwuDropdownPanelComponent, ElementRef<HTMLElement>>(
    NdwuDropdownPanelComponent,
    {read: ElementRef},
  );
  protected readonly contentOptionTemplate = contentChild(NdwuOptionTemplateDirective<T>);
  protected readonly contentDisplayTemplate = contentChild(NdwuMultiSelectDisplayDirective);
  protected readonly resolvedOptionTemplate = computed(() => {
    return this.optionTemplate() ?? this.contentOptionTemplate()?.templateRef ?? null;
  });
  protected readonly resolvedDisplayTemplate = computed(() => {
    const inputTemplate = this.displayTemplate();

    if (inputTemplate) {
      return inputTemplate;
    }

    const contentTemplate = this.contentDisplayTemplate()?.templateRef;

    return contentTemplate
      ? contentTemplate as TemplateRef<NdwuMultiSelectDisplayContext<T>>
      : null;
  });
  protected readonly effectiveAriaLabelledby = computed(() => {
    const explicitLabelledby = this.ariaLabelledby();

    if (explicitLabelledby !== null) {
      return explicitLabelledby;
    }

    if (this.ariaLabel().length > 0) {
      return null;
    }

    return this.formField?.hasLabel() ? this.formField.labelId() : null;
  });
  protected readonly triggerWidth = computed(() => this.triggerResize().width());
  protected readonly dropdownSize = computed(() => {
    return this.isMobileViewport() ? NDWU_SIZE.XL : this.sizeSvc.effectiveSize();
  });
  protected readonly normalizedOptions = computed<NdwuOption[]>(() => {
    return ndwuNormalizeOptions(
      this.options(),
      ndwuResolveOptionsAdapter(this.optionAdapter(), this.diOptionConfig),
    );
  });
  protected readonly rawByValue = computed(() => ndwuMapRawOptionsByValue(this.options(), this.normalizedOptions()));
  protected readonly renderRows = computed<OptionRow<NdwuOption>[]>(() => {
    return buildOptionRows(this.normalizedOptions(), this.groups());
  });
  protected readonly chevronIcon = computed(() => {
    return this.combobox().expanded() ? NDWU_ICON_NAME.CHEVRON_UP_S : NDWU_ICON_NAME.CHEVRON_DOWN_S;
  });
  protected readonly panelClass = computed(() => {
    const base = ['ndwu-options-panel'];

    return this.isMobileViewport() ? [...base, 'ndwu-options-panel--sheet'] : base;
  });
  protected readonly displayText = computed(() => {
    const values = this.currentValue();

    if (values.length === 0) {
      return this.placeholder();
    }

    if (values.length === 1) {
      const value = values[0];
      const option = this.normalizedOptions().find((item) => item.value === value);

      return option?.label ?? String(value);
    }

    return values
      .map((value) => this.normalizedOptions().find((item) => item.value === value)?.label ?? String(value))
      .join(', ');
  });
  protected readonly displayContext = computed<NdwuMultiSelectDisplayContext<T>>(() => {
    const values = this.currentValue();
    const normalized = this.normalizedOptions();
    const selectedOptions = normalized
      .filter((option) => values.includes(option.value))
      .flatMap((option) => {
        const rawOption = this.rawByValue().get(option.value);

        return rawOption === undefined ? [] : [rawOption];
      });

    return {
      selectedValues: values,
      normalizedOptions: normalized,
      selectedOptions,
      allOptions: this.options(),
      empty: values.length === 0,
    };
  });
  protected readonly interactiveOptionValues = computed(() => {
    return this.normalizedOptions()
      .filter((option) => !option.hidden && !option.disabled)
      .map((option) => option.value);
  });
  protected readonly allSelected = computed(() => {
    const values = this.interactiveOptionValues();
    const selectedValues = new Set(this.pendingSelection());

    return values.length > 0 && values.every((value) => selectedValues.has(value));
  });
  protected readonly indeterminate = computed(() => {
    const values = this.interactiveOptionValues();
    const selectedValues = new Set(this.pendingSelection());
    const selectedCount = values.filter((value) => selectedValues.has(value)).length;

    return selectedCount > 0 && selectedCount < values.length;
  });

  public get id(): string {
    return this.idInput() || this.generatedId;
  }

  public get empty(): boolean {
    return this.currentValue().length === 0;
  }

  public get disabled(): boolean {
    return this.disabledInput();
  }

  public get hasPlaceholder(): boolean {
    return !!this.placeholder();
  }

  public get shouldLabelFloat(): boolean {
    return this.focused() || !this.empty || this.hasPlaceholder || this.combobox().expanded();
  }

  constructor() {
    effect(() => {
      this.registry.setFocused(MULTI_SELECT_FOCUS_TYPE, this.id, this.focused());
    });

    trackExpansionTransitions(
      () => this.combobox().expanded(),
      {
        onOpen: () => {
          this.registry.setOverlayOpen(this.id, true);
          this.pendingSelection.set([...this.currentValue()]);
        },
        onClose: () => {
          this.registry.setOverlayOpen(this.id, false);
          this.blurred.emit();
        },
      },
    );

    effect(() => {
      if (this.combobox().expanded()) {
        this.pendingSelection.set([...this.currentValue()]);
      }
    });

    effect(() => {
      if (this.readonly() && this.combobox().expanded()) {
        untracked(() => this.combobox().close());
      }
    });

    this.destroyRef.onDestroy(() => {
      this.registry.setFocused(MULTI_SELECT_FOCUS_TYPE, this.id, false);
      this.registry.setOverlayOpen(this.id, false);
    });
  }

  protected readonly renderRowKey = optionRowKey;

  protected groupHeaderId(groupId: string): string {
    return optionGroupHeaderId(this.id, groupId);
  }

  protected onTriggerBlur(): void {
    this.focused.set(false);

    if (!this.disabled && !this.combobox().expanded()) {
      this.blurred.emit();
    }
  }

  protected closePanel(): void {
    this.combobox().close();
  }

  protected onSelectionChange(values: unknown[]): void {
    const selection = values as (string | number)[];

    this.pendingSelection.set(selection);

    if (!this.isMobileViewport()) {
      this.applyValue(selection);
    }
  }

  protected onConfirm(): void {
    const selection = [...this.pendingSelection()];

    if (!this.haveSameValues(selection, this.currentValue())) {
      this.applyValue(selection);
    }

    this.combobox().close();
  }

  protected onSelectAllChange(checked: boolean): void {
    const currentSelection = this.pendingSelection();
    const interactiveValues = this.interactiveOptionValues();
    const interactiveValueSet = new Set(interactiveValues);
    const newSelection = checked
      ? [...currentSelection, ...interactiveValues.filter((value) => !currentSelection.includes(value))]
      : currentSelection.filter((value) => !interactiveValueSet.has(value));

    this.onSelectionChange(newSelection);
  }

  protected isOptionSelected(value: string | number): boolean {
    return this.pendingSelection().includes(value);
  }

  private applyValue(value: (string | number)[]): void {
    this.currentValue.set(value);
    this.valueChange.emit(value);
  }

  private haveSameValues(left: readonly (string | number)[], right: readonly (string | number)[]): boolean {
    if (left.length !== right.length) {
      return false;
    }

    const leftSet = new Set(left);
    const rightSet = new Set(right);

    return leftSet.size === rightSet.size && [...leftSet].every((value) => rightSet.has(value));
  }
}
