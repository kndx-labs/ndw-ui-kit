import {
  ChangeDetectionStrategy,
  Component,
  ViewEncapsulation,
  booleanAttribute,
  computed,
  contentChild,
  contentChildren,
  inject,
  input,
  signal,
} from '@angular/core';
import {uniqueId} from '@ndw-ui-kit/core/utils';
import {NdwuSizeDirective} from '../../directives';
import {NDWU_CONTROL} from './control';
import {NdwuFloatingLabelComponent, NdwuHintDirective, NdwuRightIconDirective, NdwuSuffixDirective} from './directives';

@Component({
  selector: 'ndwu-form-field',
  templateUrl: './ndwu-form-field.component.html',
  styleUrl: './ndwu-form-field.component.scss',
  encapsulation: ViewEncapsulation.None,
  // eslint-disable-next-line @angular-eslint/prefer-on-push-component-change-detection -- reads plain NdwuControl fields; see ADR 006
  changeDetection: ChangeDetectionStrategy.Default,
  imports: [],
  hostDirectives: [{
    directive: NdwuSizeDirective,
    inputs: ['ndwuSize: size'],
  }],
})
export class NdwuFormFieldComponent {
  protected readonly sizeSvc = inject(NdwuSizeDirective);

  /** Stable id placed on the <label> element so controls can reference it via aria-labelledby. */
  public readonly labelId = signal<string>(uniqueId('ndwu-label-'));

  public readonly control = contentChild(NDWU_CONTROL, {descendants: true});

  /**
   * @deprecated since 0.7.1, removed in 0.8.0. Set `readonly` on the control
   * (`input[ndwuInput]`, `ndwu-textarea`, `ndwu-autocomplete`, `ndwu-select`);
   * the frame reads it from the control.
   */
  public readonly readonly = input(false, {transform: booleanAttribute});

  protected readonly labels = contentChildren(NdwuFloatingLabelComponent, {descendants: true});
  protected readonly hints = contentChildren(NdwuHintDirective, {descendants: true});
  protected readonly suffixes = contentChildren(NdwuSuffixDirective, {descendants: true});
  protected readonly rightIcons = contentChildren(NdwuRightIconDirective, {descendants: true});

  public readonly hasLabel = computed(() => this.labels().length > 0);
  protected readonly effectiveReadonly = computed(() => this.readonly() || (this.control()?.readonly?.() ?? false));
  protected readonly hasHint = computed(() => this.hints().length > 0);
  protected readonly hasSuffix = computed(() => this.suffixes().length > 0);
  protected readonly hasRightIcon = computed(() => {
    return this.rightIcons().length > 0 || (this.control()?.hasRightIcon ?? false);
  });

  protected get inputId(): string | null {
    return this.control()?.id ?? null;
  }

  protected get isFieldDisabled(): boolean {
    return this.control()?.disabled ?? false;
  }

  protected get isLabelFloating(): boolean {
    const control = this.control();

    if (!control) {
      return false;
    }

    if (control.shouldLabelFloat) {
      return control.shouldLabelFloat;
    }

    return control.focused() || !control.empty || (control.hasPlaceholder ?? false);
  }

  protected get rootClass(): string {
    return `ndwu-form-field ndwu-form-field--${this.sizeSvc.effectiveSize()}`;
  }

  protected get labelClass(): string {
    const floating = this.isLabelFloating ? 'ndwu-form-field__label--floating' : '';
    const disabled = this.isFieldDisabled ? 'ndwu-form-field__label--disabled' : '';

    return `ndwu-form-field__label ${floating} ${disabled}`.trim();
  }
}
