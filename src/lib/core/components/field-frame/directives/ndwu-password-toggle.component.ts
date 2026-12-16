import {ChangeDetectionStrategy, Component, computed, effect, inject, input, model, signal} from '@angular/core';
import {toSignal} from '@angular/core/rxjs-interop';
import {NdwuTranslationService} from '@ndw-ui-kit/core/l10n';
import {NDWU_ICON_NAME} from '../../../../icon-names';
import {NdwuIconComponent} from '../../icon/ndwu-icon.component';
import {NdwuRightIconDirective} from './ndwu-right-icon.directive';

const DEFAULT_SHOW_LABEL = 'Show password';
const DEFAULT_HIDE_LABEL = 'Hide password';
const INPUT_RIGHT_ICON_CLASS = 'ndwu-form-field__input--has-right-icon';

@Component({
  // eslint-disable-next-line @angular-eslint/component-selector
  selector: 'button[ndwuPasswordToggle]',
  standalone: true,
  template: '<ndwu-icon [name]="icon()" />',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NdwuIconComponent],
  hostDirectives: [NdwuRightIconDirective],
  host: {
    'class': 'ndwu-form-field__right-icon ndwu-form-field__password-toggle',
    'type': 'button',
    '[disabled]': 'inputDisabled()',
    '[attr.aria-label]': 'ariaLabel()',
    '[attr.aria-controls]': 'for().id || null',
    '(mousedown)': '$event.preventDefault()',
    '(click)': 'toggleVisibility()',
  },
})
export class NdwuPasswordToggleComponent {
  private readonly translation = inject(NdwuTranslationService);

  public readonly for = input.required<HTMLInputElement>();
  public readonly visible = model<boolean>(false);
  public readonly showLabel = input<string>(DEFAULT_SHOW_LABEL);
  public readonly hideLabel = input<string>(DEFAULT_HIDE_LABEL);

  private readonly langChange = toSignal(this.translation.onLangChange$);
  protected readonly inputDisabled = signal<boolean>(false);

  protected readonly icon = computed(() => {
    return this.visible() ? NDWU_ICON_NAME.EYE_OFF_S : NDWU_ICON_NAME.EYE_ON_S;
  });

  protected readonly ariaLabel = computed(() => {
    this.langChange();

    const label = this.visible() ? this.hideLabel() : this.showLabel();
    const fallback = this.visible() ? DEFAULT_HIDE_LABEL : DEFAULT_SHOW_LABEL;

    return this.translation.instant(label || fallback);
  });

  protected readonly syncInputType = effect(() => {
    const inputElement = this.for();

    inputElement.type = this.visible() ? 'text' : 'password';
  });

  protected readonly syncInputPadding = effect((onCleanup) => {
    const inputElement = this.for();
    const hadRightIconClass = inputElement.classList.contains(INPUT_RIGHT_ICON_CLASS);

    inputElement.classList.add(INPUT_RIGHT_ICON_CLASS);

    onCleanup(() => {
      if (!hadRightIconClass) {
        inputElement.classList.remove(INPUT_RIGHT_ICON_CLASS);
      }
    });
  });

  protected readonly observeDisabled = effect((onCleanup) => {
    const inputElement = this.for();
    const observer = new MutationObserver(() => {
      this.inputDisabled.set(inputElement.disabled);
    });

    this.inputDisabled.set(inputElement.disabled);
    observer.observe(inputElement, {attributes: true, attributeFilter: ['disabled']});

    onCleanup(() => observer.disconnect());
  });

  protected toggleVisibility(): void {
    this.visible.update((visible) => !visible);
  }
}
