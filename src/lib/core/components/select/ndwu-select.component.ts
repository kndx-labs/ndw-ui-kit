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
import {NdwuIconButtonComponent} from '../button/icon-button/ndwu-icon-button.component';
import {NdwuDropdownPanelComponent, NdwuPanelHeaderDirective} from '../dropdown-panel';
import {NDWU_CONTROL, type NdwuControl} from '../field-frame/control/ndwu-control';
import {NdwuFormFieldComponent} from '../field-frame/ndwu-form-field.component';
import {NdwuIconComponent} from '../icon/ndwu-icon.component';
import {
  type NdwuOptionTemplateContext,
  NdwuOptionTemplateDirective,
  NdwuStyledGroupHeaderComponent,
  NdwuStyledListboxComponent,
  NdwuStyledOptionComponent,
} from '../styled-listbox';

const SELECT_FOCUS_TYPE = NDWU_INTERACTION_FOCUS_TYPE.SELECT;

/**
 * Select control without an Angular forms dependency. Place it inside
 * `ndwu-form-field` for correct sizing and frame styles. The frame needs its
 * own `[size]` input. The form-field reads `readonly` from this control.
 */
@Component({
  selector: 'ndwu-select',
  templateUrl: './ndwu-select.component.html',
  styleUrl: './ndwu-select.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    NgTemplateOutlet,
    NdwuLocalizeIfPipe,
    NdwuLocalizePipe,
    NdwuComboboxDirective,
    NdwuComboboxInputDirective,
    NdwuComboboxPopoverBridgeDirective,
    NdwuDropdownPanelComponent,
    NdwuIconButtonComponent,
    NdwuIconComponent,
    NdwuPanelHeaderDirective,
    NdwuPopoverTriggerDirective,
    NdwuResizeObserverDirective,
    NdwuStyledGroupHeaderComponent,
    NdwuStyledListboxComponent,
    NdwuStyledOptionComponent,
  ],
  providers: [{
    provide: NDWU_CONTROL,
    useExisting: forwardRef(() => NdwuSelectComponent),
  }],
  hostDirectives: [{
    directive: NdwuSizeDirective,
    inputs: ['ndwuSize: size'],
  }],
})
export class NdwuSelectComponent<T = NdwuOption> implements NdwuControl {
  protected readonly ICON_NAME = NDWU_ICON_NAME;
  protected readonly sizeSvc = inject(NdwuSizeDirective);
  protected readonly formField = inject(NdwuFormFieldComponent, {optional: true});
  protected readonly registry = inject(NdwuInteractionRegistry);
  protected readonly destroyRef = inject(DestroyRef);
  protected readonly dropdownControllerFactory = ndwuCreateDropdownController;
  protected readonly diOptionConfig = inject(NDWU_OPTION_CONFIG, {optional: true}) ?? null;

  /**
   * Value of the selected option. User selection updates display and emits
   * `valueChange`, even if `value` is unchanged. Bind `[(value)]` to keep them in sync.
   */
  public readonly value = input<string | number | null>(null);
  public readonly options = input<readonly T[]>([]);
  public readonly optionAdapter = input<NdwuOptionAdapter<T> | undefined>(undefined);
  public readonly groups = input<readonly NdwuOptionGroup[]>([]);
  public readonly localizeLabels = input(true, {transform: booleanAttribute});
  public readonly maxVisibleOptions = input<number | null>(null);
  public readonly optionTemplate = input<TemplateRef<NdwuOptionTemplateContext<T>> | null>(null);
  public readonly placeholder = input<string>('');
  public readonly sheetTitle = input<string>('');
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

  public readonly valueChange = output<string | number>();
  public readonly blurred = output<void>();

  public readonly focused = signal(false);
  protected readonly currentValue = linkedSignal(() => this.value());

  protected readonly generatedId = uniqueId('ndwu-select-');
  protected readonly isMobileViewport = injectIsHandset();
  protected readonly combobox = viewChild.required(NdwuComboboxDirective);
  protected readonly triggerResize = viewChild.required(NdwuResizeObserverDirective);
  protected readonly panelRef = viewChild<NdwuDropdownPanelComponent, ElementRef<HTMLElement>>(
    NdwuDropdownPanelComponent,
    {read: ElementRef},
  );
  protected readonly contentOptionTemplate = contentChild(NdwuOptionTemplateDirective<T>);
  protected readonly resolvedOptionTemplate = computed(() => {
    return this.optionTemplate() ?? this.contentOptionTemplate()?.templateRef ?? null;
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

  public get id(): string {
    return this.idInput() || this.generatedId;
  }

  public get empty(): boolean {
    /** Only null, undefined, and '' count as empty. An option with value '' is shown as not selected. */
    const value = this.currentValue() as string | number | null | undefined;

    return value === null || value === undefined || value === '';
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

  protected readonly displayText = computed(() => {
    if (this.empty) {
      return this.placeholder();
    }

    const value = this.currentValue();
    const option = this.normalizedOptions().find((item) => item.value === value);

    return option?.label ?? String(value);
  });

  constructor() {
    effect(() => {
      this.registry.setFocused(SELECT_FOCUS_TYPE, this.id, this.focused());
    });

    trackExpansionTransitions(
      () => this.combobox().expanded(),
      {
        onOpen: () => this.registry.setOverlayOpen(this.id, true),
        onClose: () => {
          this.registry.setOverlayOpen(this.id, false);
          this.blurred.emit();
        },
      },
    );

    effect(() => {
      if (this.readonly() && this.combobox().expanded()) {
        untracked(() => this.combobox().close());
      }
    });

    this.destroyRef.onDestroy(() => {
      this.registry.setFocused(SELECT_FOCUS_TYPE, this.id, false);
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
    if (values.length > 0) {
      const value = values[0] as string | number;

      this.currentValue.set(value);
      this.valueChange.emit(value);
      this.combobox().close();
    }
  }
}
