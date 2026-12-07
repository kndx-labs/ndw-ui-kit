import {ChangeDetectionStrategy, Component, OnInit, booleanAttribute, inject, input} from '@angular/core';
import {NgControl} from '@angular/forms';
import {NdwuCheckboxComponent, NdwuSizeDirective} from '@ndw-ui-kit/core';
import {NdwuFormFieldBase} from '../../classes/form-field-base';
import {setValueAccessor, syncIsInvalid} from '../../form-field.utils';

@Component({
  selector: 'ndwu-checkbox-field',
  templateUrl: './ndwu-checkbox-field.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NdwuCheckboxComponent],
  hostDirectives: [{
    directive: NdwuSizeDirective,
    inputs: ['ndwuSize: size'],
  }],
})
export class NdwuCheckboxFieldComponent extends NdwuFormFieldBase<boolean> implements OnInit {
  protected readonly sizeSvc = inject(NdwuSizeDirective);

  public readonly label = input<string>('');
  public readonly secondaryText = input<string>('');
  public readonly inputId = input<string>('');
  public readonly ndwuRequired = input(false, {transform: booleanAttribute});

  constructor(
    // eslint-disable-next-line @angular-eslint/prefer-inject -- overrides the base NgControl; changing it is a breaking change
    protected override ngControl: NgControl,
  ) {
    super(false);
    setValueAccessor(this.ngControl, this);
  }

  public ngOnInit(): void {
    const control = this.ngControl?.control;

    if (!control) {
      return;
    }

    syncIsInvalid(control, this.isInvalid, this.destroyRef);
  }

  public onBlur(): void {
    this.onTouched();
  }

  public onCheckedChange(checked: boolean): void {
    this.handleChange(checked);
  }
}
