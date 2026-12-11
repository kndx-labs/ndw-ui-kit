import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  computed,
  contentChild,
  effect,
  inject,
  input,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import {NgTemplateOutlet} from '@angular/common';
import {
  NDWU_ICON_NAME,
  NDWU_OPTION_CONFIG,
  NDWU_SIZE,
  NdwuButtonBaseDirective,
  NdwuCheckboxComponent,
  type NdwuControl,
  NdwuControlProviderDirective,
  NdwuDropdownPanelComponent,
  NdwuFloatingLabelComponent,
  NdwuFormFieldComponent,
  NdwuHintDirective,
  NdwuIconButtonComponent,
  NdwuIconComponent,
  type NdwuOption,
  type NdwuOptionAdapter,
  NdwuOptionTemplateDirective,
  NdwuPanelFooterDirective,
  NdwuPanelHeaderDirective,
  NdwuResizeObserverDirective,
  NdwuSizeDirective,
  NdwuStyledGroupHeaderComponent,
  NdwuStyledListboxComponent,
  NdwuStyledOptionComponent,
  ndwuMapRawOptionsByValue,
  ndwuNormalizeOptions,
  ndwuResolveOptionsAdapter,
} from '@ndw-ui-kit/core';
import {
  NdwuComboboxDirective,
  NdwuComboboxInputDirective,
  NdwuComboboxPopoverBridgeDirective,
} from '@ndw-ui-kit/core/aria';
import {NdwuLocalizeIfPipe, NdwuLocalizePipe} from '@ndw-ui-kit/core/l10n';
import {NdwuPopoverTriggerDirective} from '@ndw-ui-kit/core/popover';
import {type OptionRow, buildOptionRows} from '@ndw-ui-kit/core/utils';
import {NdwuHelperMessageComponent} from '../../parts/helper-message/ndwu-helper-message.component';
import {
  type NdwuMultiSelectDisplayContext,
  NdwuMultiSelectDisplayDirective,
} from './ndwu-multi-select-display.directive';
import {NdwuSelectFieldBase} from '../../classes/select-field-base.directive';

@Component({
  selector: 'ndwu-multi-select-field',
  templateUrl: './ndwu-multi-select-field.component.html',
  styleUrl: './ndwu-multi-select-field.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    NdwuButtonBaseDirective,
    NdwuCheckboxComponent,
    NdwuComboboxDirective,
    NdwuComboboxInputDirective,
    NdwuComboboxPopoverBridgeDirective,
    NdwuControlProviderDirective,
    NdwuDropdownPanelComponent,
    NdwuFloatingLabelComponent,
    NdwuFormFieldComponent,
    NdwuHelperMessageComponent,
    NdwuHintDirective,
    NdwuIconButtonComponent,
    NdwuIconComponent,
    NdwuLocalizeIfPipe,
    NdwuLocalizePipe,
    NdwuPanelFooterDirective,
    NdwuPanelHeaderDirective,
    NdwuPopoverTriggerDirective,
    NdwuResizeObserverDirective,
    NdwuStyledGroupHeaderComponent,
    NdwuStyledListboxComponent,
    NdwuStyledOptionComponent,
    NgTemplateOutlet,
  ],
  hostDirectives: [{
    directive: NdwuSizeDirective,
    inputs: ['ndwuSize: size'],
  }],
})
export class NdwuMultiSelectFieldComponent<T = NdwuOption> extends NdwuSelectFieldBase<(string | number)[]>
  implements NdwuControl {
  protected readonly ICON_NAME = NDWU_ICON_NAME;
  protected readonly displayTemplate = contentChild(NdwuMultiSelectDisplayDirective);
  protected readonly optionTemplate = contentChild(NdwuOptionTemplateDirective);
  protected readonly diOptionConfig = inject(NDWU_OPTION_CONFIG, {optional: true}) ?? null;

  protected readonly triggerResize = viewChild.required(NdwuResizeObserverDirective);
  protected readonly triggerWidth = computed(() => this.triggerResize().width());

  public readonly label = input<string>('');
  public readonly readonly = input(false, {transform: booleanAttribute});
  public readonly placeholder = input<string>('');
  public readonly hint = input<string>('');
  public readonly ndwuRequired = input(false, {transform: booleanAttribute});
  public readonly options = input<readonly T[]>([]);
  public readonly optionAdapter = input<NdwuOptionAdapter<T> | undefined>(undefined);
  public readonly showSelectAll = input(true, {transform: booleanAttribute});
  public readonly selectAllLabel = input<string>('Select all');
  public readonly confirmBtnLabel = input<string>('Confirm');
  public readonly closeButtonAriaLabel = input<string>('Close');

  // == NdwuControl ===========================================================
  public get empty(): boolean {
    return !(this.inputValue?.length);
  }

  // == Component-specific ====================================================
  protected readonly pendingSelection = signal<(string | number)[]>([]);

  protected readonly dropdownSize = computed(() => {
    return this.isMobileViewport() ? NDWU_SIZE.XL : this.sizeSvc.effectiveSize();
  });

  protected readonly normalizedOptions = computed<NdwuOption[]>(() => {
    return ndwuNormalizeOptions(
      this.options(),
      ndwuResolveOptionsAdapter(this.optionAdapter(), this.diOptionConfig),
    );
  });

  protected readonly rawByValue = computed(() => {
    return ndwuMapRawOptionsByValue(this.options(), this.normalizedOptions());
  });

  protected readonly renderRows = computed<OptionRow<NdwuOption>[]>(() => {
    return buildOptionRows(this.normalizedOptions(), this.groups());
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

  protected get displayText(): string {
    // Track pendingSelection signal to ensure reactivity while panel is open
    this.pendingSelection();

    const ids = this.inputValue;
    const opts = this.normalizedOptions();

    if (!ids?.length) {
      return this.placeholder();
    }

    if (ids.length === 1) {
      const id = ids[0];
      const option = opts.find((o) => o.value === id);

      return option?.label ?? String(id);
    }

    return ids
      .map((id) => opts.find((o) => o.value === id)?.label ?? String(id))
      .join(', ');
  }

  protected get displayContext(): NdwuMultiSelectDisplayContext<T> {
    // Track pendingSelection signal to ensure reactivity while panel is open
    this.pendingSelection();

    const ids = this.inputValue ?? [];
    const normalized = this.normalizedOptions();
    const allOpts = this.options();
    const selectedRaw = normalized
      .filter((option) => ids.includes(option.value))
      .flatMap((option) => {
        const rawOption = this.rawByValue().get(option.value);

        return rawOption === undefined ? [] : [rawOption];
      });

    return {
      selectedValues: ids,
      normalizedOptions: normalized,
      selectedOptions: selectedRaw,
      allOptions: allOpts,
      empty: ids.length === 0,
    };
  }

  constructor() {
    super([], 'ndwu-multi-select-trigger-');

    effect(() => {
      if (this.readonly() && this.combobox()?.expanded()) {
        untracked(() => this.combobox()?.close());
      }
    });
  }

  protected override onPanelOpened(): void {
    super.onPanelOpened();
    this.pendingSelection.set(this.inputValue ?? []);
  }

  protected onSelectionChange(values: unknown[]): void {
    const selection = values as (string | number)[];

    this.pendingSelection.set(selection);

    if (!this.isMobileViewport()) {
      this.handleChange(selection);
    }
  }

  protected onConfirm(): void {
    this.handleChange(this.pendingSelection());
    this.combobox()?.close();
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
}
