import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  OnInit,
  booleanAttribute,
  computed,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import {
  NdwuFloatingLabelComponent,
  NdwuFormFieldComponent,
  NdwuHintDirective,
  NdwuIconComponent,
  type NdwuIconName,
  NdwuInputDirective,
  NdwuPasswordToggleComponent,
  NdwuRightIconDirective,
  NdwuSizeDirective,
} from '@ndw-ui-kit/core';
import {NdwuLocalizePipe} from '@ndw-ui-kit/core/l10n';
import {NdwuFormFieldBase} from '../../classes/form-field-base';
import {NdwuHelperMessageComponent} from '../../parts/helper-message/ndwu-helper-message.component';

@Component({
  selector: 'ndwu-input-field',
  templateUrl: './ndwu-input-field.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    NdwuLocalizePipe,
    NdwuFormFieldComponent,
    NdwuHelperMessageComponent,
    NdwuHintDirective,
    NdwuIconComponent,
    NdwuInputDirective,
    NdwuFloatingLabelComponent,
    NdwuPasswordToggleComponent,
    NdwuRightIconDirective,
  ],
  hostDirectives: [{
    directive: NdwuSizeDirective,
    inputs: ['ndwuSize: size'],
  }],
})
export class NdwuInputFieldComponent extends NdwuFormFieldBase<string> implements OnInit {
  protected readonly sizeSvc = inject(NdwuSizeDirective);

  public readonly label = input<string>('');
  public readonly placeholder = input<string>('');
  public readonly hint = input<string>('');
  public readonly ndwuRequired = input(false, {transform: booleanAttribute});
  public readonly type = input<'text' | 'password'>('text');
  public readonly readonly = input(false, {transform: booleanAttribute});

  public readonly rightIcon = input<NdwuIconName | undefined>(undefined);
  public readonly rightIconClicked = output<MouseEvent>();

  public readonly showPasswordIconLabel = input<string>('');
  public readonly hidePasswordIconLabel = input<string>('');

  protected readonly isPasswordVisible = signal<boolean>(false);
  protected readonly isPasswordInput = computed(() => {
    return this.type() === 'password';
  });

  protected readonly showRightIcon = computed(() => {
    return !!this.rightIcon() && !this.isPasswordInput();
  });

  protected readonly hasRightIcon = computed(() => {
    return this.isPasswordInput() || this.showRightIcon();
  });

  protected readonly input = viewChild<ElementRef<HTMLInputElement>>('input');

  constructor() {
    super('');
  }

  public ngOnInit(): void {
    this.initValidationState();
  }

  public onBlur(): void {
    this.onTouched();
  }

  public onInput(event: Event): void {
    const target = event.target as HTMLInputElement;

    this.handleChange(target.value);
  }

  public togglePasswordVisibility(): void {
    this.isPasswordVisible.update((value) => !value);
  }

  public onRightIconClick(event: MouseEvent): void {
    this.rightIconClicked.emit(event);
  }

  public setFocus(): void {
    this.input()?.nativeElement?.focus();
  }
}
