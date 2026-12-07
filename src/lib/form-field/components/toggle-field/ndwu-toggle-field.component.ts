import {ChangeDetectionStrategy, Component, inject, input} from '@angular/core';
import {NgControl} from '@angular/forms';
import {NDWU_TOGGLE_COLOR, NdwuSizeDirective, type NdwuToggleColor, NdwuToggleComponent} from '@ndw-ui-kit/core';
import {NdwuFormFieldBase} from '../../classes/form-field-base';
import {setValueAccessor} from '../../form-field.utils';

@Component({
  selector: 'ndwu-toggle-field',
  templateUrl: './ndwu-toggle-field.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    NdwuToggleComponent,
  ],
  hostDirectives: [{
    directive: NdwuSizeDirective,
    inputs: ['ndwuSize: size'],
  }],
})
export class NdwuToggleFieldComponent extends NdwuFormFieldBase<boolean> {
  protected readonly sizeSvc = inject(NdwuSizeDirective);

  public readonly label = input<string>('');
  public readonly secondaryText = input<string>('');
  public readonly inputId = input<string>('');
  public readonly color = input<NdwuToggleColor>(NDWU_TOGGLE_COLOR.BRAND);

  constructor(
    // eslint-disable-next-line @angular-eslint/prefer-inject -- overrides the base NgControl; changing it is a breaking change
    protected override ngControl: NgControl,
  ) {
    super(false);
    setValueAccessor(this.ngControl, this);
  }

  public onBlur(): void {
    this.onTouched();
  }

  public onCheckedChange(checked: boolean): void {
    this.handleChange(checked);
  }
}
