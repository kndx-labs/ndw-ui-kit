import {NgTemplateOutlet} from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  computed,
  contentChild,
  inject,
  input,
  viewChild,
} from '@angular/core';
import {
  NDWU_ICON_NAME,
  NDWU_OPTION_CONFIG,
  NDWU_SIZE,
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
import {NdwuLocalizeIfPipe, NdwuLocalizePipe} from '@ndw-ui-kit/core/l10n';
import {
  NdwuComboboxDirective,
  NdwuComboboxInputDirective,
  NdwuComboboxPopoverBridgeDirective,
} from '@ndw-ui-kit/core/aria';
import {NdwuPopoverTriggerDirective} from '@ndw-ui-kit/core/popover';
import {type OptionRow, buildOptionRows} from '@ndw-ui-kit/core/utils';
import {NdwuSelectFieldBase} from '../../classes/select-field-base.directive';
import {NdwuHelperMessageComponent} from '../../parts/helper-message/ndwu-helper-message.component';

@Component({
  selector: 'ndwu-select-field',
  templateUrl: './ndwu-select-field.component.html',
  styleUrl: './ndwu-select-field.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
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
export class NdwuSelectFieldComponent<T = NdwuOption> extends NdwuSelectFieldBase<string | number>
  implements NdwuControl {
  protected readonly ICON_NAME = NDWU_ICON_NAME;
  protected readonly diOptionConfig = inject(NDWU_OPTION_CONFIG, {optional: true}) ?? null;
  protected readonly optionTemplate = contentChild(NdwuOptionTemplateDirective);

  protected readonly triggerResize = viewChild.required(NdwuResizeObserverDirective);
  protected readonly triggerWidth = computed(() => this.triggerResize().width());

  public readonly label = input<string>('');
  public readonly placeholder = input<string>('');
  public readonly hint = input<string>('');
  public readonly ndwuRequired = input(false, {transform: booleanAttribute});
  public readonly options = input<readonly T[]>([]);
  public readonly optionAdapter = input<NdwuOptionAdapter<T> | undefined>(undefined);
  public readonly closeButtonAriaLabel = input<string>('Close');

  // == NdwuControl ===========================================================
  /**
   * Only null, undefined, and '' count as empty. An option with value '' is therefore shown as not selected.
   */
  public get empty(): boolean {
    const value = this.inputValue as string | number | null | undefined;

    return value === null || value === undefined || value === '';
  }

  protected readonly dropdownSize = computed(() => {
    return this.isMobileViewport() ? NDWU_SIZE.XL : this.sizeSvc.effectiveSize();
  });

  // == Component-specific ====================================================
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

  protected get displayText(): string {
    if (this.empty) {
      return this.placeholder();
    }

    const value = this.inputValue;
    const option = this.normalizedOptions().find((o) => o.value === value);

    return option?.label ?? String(value);
  }

  constructor() {
    super('', 'ndwu-select-trigger-');
  }

  protected onSelectionChange(values: unknown[]): void {
    if (values.length > 0) {
      this.handleChange(values[0] as string | number);
      this.combobox()?.close();
    }
  }
}
