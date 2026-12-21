import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  type TemplateRef,
  booleanAttribute,
  computed,
  contentChild,
  inject,
  input,
} from '@angular/core';
import {
  NdwuFloatingLabelComponent,
  NdwuFormFieldComponent,
  NdwuHintDirective,
  NdwuMultiSelectComponent,
  type NdwuMultiSelectDisplayContext,
  NdwuMultiSelectDisplayDirective,
  type NdwuOption,
  type NdwuOptionAdapter,
  type NdwuOptionGroup,
  NdwuOptionTemplateDirective,
  NdwuSizeDirective,
} from '@ndw-ui-kit/core';
import {uniqueId} from '@ndw-ui-kit/core/utils';
import {NdwuFormFieldBase} from '../../classes/form-field-base';
import {NdwuHelperMessageComponent} from '../../parts/helper-message/ndwu-helper-message.component';

@Component({
  selector: 'ndwu-multi-select-field',
  templateUrl: './ndwu-multi-select-field.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    NdwuFloatingLabelComponent,
    NdwuFormFieldComponent,
    NdwuHelperMessageComponent,
    NdwuHintDirective,
    NdwuMultiSelectComponent,
  ],
  hostDirectives: [{
    directive: NdwuSizeDirective,
    inputs: ['ndwuSize: size'],
  }],
})
export class NdwuMultiSelectFieldComponent<T = NdwuOption> extends NdwuFormFieldBase<(string | number)[]>
  implements OnInit {
  protected readonly sizeSvc = inject(NdwuSizeDirective);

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
  public readonly localizeLabels = input(true, {transform: booleanAttribute});
  public readonly maxVisibleOptions = input<number | null>(null);
  public readonly groups = input<readonly NdwuOptionGroup[]>([]);

  protected readonly hintId = `${uniqueId('ndwu-multi-select-field-')}-hint`;
  protected readonly displayTemplateDirective = contentChild(NdwuMultiSelectDisplayDirective);
  protected readonly optionTemplateDirective = contentChild(NdwuOptionTemplateDirective<T>);
  protected readonly resolvedDisplayTemplate = computed<TemplateRef<NdwuMultiSelectDisplayContext<T>> | null>(() => {
    const templateRef = this.displayTemplateDirective()?.templateRef;

    return templateRef ? templateRef as TemplateRef<NdwuMultiSelectDisplayContext<T>> : null;
  });

  protected readonly hasHelperMessage = computed(() => {
    return !!this.errorMessage() || !!this.hint();
  });

  constructor() {
    super([]);
  }

  public ngOnInit(): void {
    this.initValidationState();
  }

  public override writeValue(value: (string | number)[] | null | undefined): void {
    super.writeValue(value ?? []);
  }

  public onValueChange(value: (string | number)[]): void {
    this.handleChange(value);
  }

  public onBlur(): void {
    this.onTouched();
  }
}
