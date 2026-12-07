import {ChangeDetectionStrategy, Component, booleanAttribute, computed, inject, input} from '@angular/core';
import {NgControl} from '@angular/forms';
import {
  NDWU_OPTION_CONFIG,
  type NdwuOption,
  type NdwuOptionAdapter,
  NdwuRadioButtonComponent,
  NdwuRadioGroupComponent,
  NdwuSizeDirective,
  ndwuNormalizeOptions,
  ndwuResolveOptionsAdapter,
} from '@ndw-ui-kit/core';
import {NdwuFormFieldBase} from '../../classes/form-field-base';
import {setValueAccessor} from '../../form-field.utils';

@Component({
  selector: 'ndwu-radio-field',
  templateUrl: './ndwu-radio-field.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    NdwuRadioGroupComponent,
    NdwuRadioButtonComponent,
  ],
  hostDirectives: [{
    directive: NdwuSizeDirective,
    inputs: ['ndwuSize: size'],
  }],
})
export class NdwuRadioFieldComponent<T = NdwuOption> extends NdwuFormFieldBase<string | number> {
  protected readonly sizeSvc = inject(NdwuSizeDirective);
  protected readonly diOptionConfig = inject(NDWU_OPTION_CONFIG, {optional: true}) ?? null;

  public readonly options = input<readonly T[]>([]);
  public readonly ndwuRequired = input(false, {transform: booleanAttribute});
  public readonly optionAdapter = input<NdwuOptionAdapter<T> | undefined>(undefined);

  protected readonly normalizedOptions = computed<NdwuOption[]>(() => {
    return ndwuNormalizeOptions(
      this.options(),
      ndwuResolveOptionsAdapter(this.optionAdapter(), this.diOptionConfig),
    );
  });

  constructor(
    // eslint-disable-next-line @angular-eslint/prefer-inject -- overrides the base NgControl; changing it is a breaking change
    protected override ngControl: NgControl,
  ) {
    super('');
    setValueAccessor(this.ngControl, this);
  }

  public onBlur(): void {
    this.onTouched();
  }

  public onValueChange(value: string | number): void {
    this.handleChange(value);
  }
}
