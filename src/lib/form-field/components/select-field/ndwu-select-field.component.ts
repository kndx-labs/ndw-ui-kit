import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  booleanAttribute,
  computed,
  contentChild,
  inject,
  input,
  viewChild,
} from '@angular/core';
import {
  NdwuFloatingLabelComponent,
  NdwuFormFieldComponent,
  NdwuHintDirective,
  type NdwuOption,
  type NdwuOptionAdapter,
  type NdwuOptionGroup,
  NdwuOptionTemplateDirective,
  NdwuSelectComponent,
  NdwuSizeDirective,
} from '@ndw-ui-kit/core';
import {uniqueId} from '@ndw-ui-kit/core/utils';
import {NdwuFormFieldBase} from '../../classes/form-field-base';
import {NdwuHelperMessageComponent} from '../../parts/helper-message/ndwu-helper-message.component';

@Component({
  selector: 'ndwu-select-field',
  templateUrl: './ndwu-select-field.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    NdwuFloatingLabelComponent,
    NdwuFormFieldComponent,
    NdwuHelperMessageComponent,
    NdwuHintDirective,
    NdwuSelectComponent,
  ],
  hostDirectives: [{
    directive: NdwuSizeDirective,
    inputs: ['ndwuSize: size'],
  }],
})
export class NdwuSelectFieldComponent<T = NdwuOption> extends NdwuFormFieldBase<string | number> implements OnInit {
  protected readonly sizeSvc = inject(NdwuSizeDirective);

  public readonly label = input<string>('');
  public readonly placeholder = input<string>('');
  public readonly hint = input<string>('');
  public readonly ndwuRequired = input(false, {transform: booleanAttribute});
  public readonly options = input<readonly T[]>([]);
  public readonly optionAdapter = input<NdwuOptionAdapter<T> | undefined>(undefined);
  public readonly closeButtonAriaLabel = input<string>('Close');
  public readonly localizeLabels = input(true, {transform: booleanAttribute});
  public readonly maxVisibleOptions = input<number | null>(null);
  public readonly groups = input<readonly NdwuOptionGroup[]>([]);

  protected readonly hintId = `${uniqueId('ndwu-select-field-')}-hint`;
  protected readonly optionTemplateDirective = contentChild(NdwuOptionTemplateDirective);
  protected readonly formField = viewChild(NdwuFormFieldComponent);
  protected readonly select = viewChild(NdwuSelectComponent);

  protected readonly hasHelperMessage = computed(() => {
    return !!this.errorMessage() || !!this.hint();
  });

  constructor() {
    super('');
  }

  public ngOnInit(): void {
    this.initValidationState();
  }

  public override writeValue(value: string | number | null): void {
    const normalizedValue = value ?? '';

    super.writeValue(normalizedValue);
    this.select()?.setValue(value);
  }

  public onValueChange(value: string | number): void {
    this.handleChange(value);
  }

  public onBlur(): void {
    this.onTouched();
  }
}
