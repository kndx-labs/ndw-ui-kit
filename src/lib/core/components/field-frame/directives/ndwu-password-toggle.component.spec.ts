import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injectable,
  computed,
  provideZonelessChangeDetection,
  signal,
  viewChild,
} from '@angular/core';
import {FormControl, ReactiveFormsModule} from '@angular/forms';
import {type ComponentFixture, TestBed} from '@angular/core/testing';
import {By} from '@angular/platform-browser';
import {
  NDWU_ICON_NAME,
  NdwuFloatingLabelComponent,
  NdwuFormFieldComponent,
  NdwuInputDirective,
  type NdwuPasswordStrength,
} from '@ndw-ui-kit/core';
import {NdwuTranslationService} from '@ndw-ui-kit/core/l10n';
import {Subject} from 'rxjs';
import {NDWU_VALIDATION_PROCESSOR} from '../../../../form-field/validation/validation-processor.token';
import {NdwuInputFieldComponent} from '../../../../form-field/components/input-field/ndwu-input-field.component';
import {NdwuPasswordInputFieldComponent} from '../../../../form-field/components/password-input-field/ndwu-password-input-field.component';
import {NdwuPasswordToggleComponent} from './ndwu-password-toggle.component';

@Component({
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    NdwuFloatingLabelComponent,
    NdwuFormFieldComponent,
    NdwuInputDirective,
    NdwuPasswordToggleComponent,
  ],
  template: `
    <form (submit)="onSubmit($event)">
      <ndwu-form-field>
        <ndwu-floating-label label="Password" />
        <input
          ndwuInput
          #passwordInput
          type="password"
          autocomplete="current-password"
          [formControl]="control"
          [readonly]="readonly()"
        />
        <button
          ndwuPasswordToggle
          [for]="passwordInput"
          [(visible)]="visible"
          [showLabel]="showLabel()"
          [hideLabel]="hideLabel()"
        ></button>
      </ndwu-form-field>
    </form>
  `,
})
class PasswordToggleTestHostComponent {
  public readonly control = new FormControl('secret');
  public readonly visible = signal<boolean>(false);
  public readonly readonly = signal<boolean>(false);
  public readonly showLabel = signal<string>('Reveal');
  public readonly hideLabel = signal<string>('Conceal');
  public submitCount = 0;

  public onSubmit(event: Event): void {
    event.preventDefault();
    this.submitCount += 1;
  }
}

@Component({
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, NdwuInputFieldComponent, NdwuPasswordInputFieldComponent],
  template: `
    <ndwu-input-field
      #inputField
      type="password"
      [formControl]="inputControl"
    />
    <ndwu-password-input-field
      #passwordField
      [formControl]="passwordControl"
      [strength]="strength()"
    />
  `,
})
class PasswordFieldWrappersTestHostComponent {
  public readonly inputControl = new FormControl('input secret');
  public readonly passwordControl = new FormControl('password secret');
  public readonly strength = signal<NdwuPasswordStrength | null>(null);
}

@Component({
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NdwuInputFieldComponent],
  template: '<ndwu-input-field label="Search" [rightIcon]="rightIcon" />',
})
class InputFieldRightIconTestHostComponent {
  public readonly rightIcon = NDWU_ICON_NAME.SEARCH_S;
}

@Component({
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NdwuInputDirective, NdwuPasswordToggleComponent],
  template: `
    <input ndwuInput #primary type="password" />
    <input ndwuInput #alternate type="password" />
    <button
      ndwuPasswordToggle
      [for]="target().nativeElement"
    ></button>
  `,
})
class PasswordToggleTargetChangeTestHostComponent {
  public readonly useAlternate = signal<boolean>(false);
  protected readonly primary = viewChild.required<ElementRef<HTMLInputElement>>('primary');
  protected readonly alternate = viewChild.required<ElementRef<HTMLInputElement>>('alternate');
  protected readonly target = computed(() => {
    return this.useAlternate() ? this.alternate() : this.primary();
  });
}

@Injectable()
class PasswordToggleTestTranslationService extends NdwuTranslationService {
  public readonly onLangChange$ = new Subject<unknown>();
  public language = 'en';

  public instant(key: string): string {
    return `${this.language}:${key}`;
  }
}

const createFixture = (): ComponentFixture<PasswordToggleTestHostComponent> => {
  const fixture = TestBed.createComponent(PasswordToggleTestHostComponent);

  fixture.detectChanges();

  return fixture;
};

const getInput = (fixture: ComponentFixture<PasswordToggleTestHostComponent>): HTMLInputElement => {
  const input = (fixture.nativeElement as HTMLElement).querySelector<HTMLInputElement>('input[ndwuInput]');

  if (!input) {
    throw new Error('Password input not found.');
  }

  return input;
};

const getToggle = (fixture: ComponentFixture<PasswordToggleTestHostComponent>): HTMLButtonElement => {
  const toggle = (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('button[ndwuPasswordToggle]');

  if (!toggle) {
    throw new Error('Password toggle not found.');
  }

  return toggle;
};

const flushMutationObserver = async (): Promise<void> => {
  await Promise.resolve();
};

describe('NdwuPasswordToggleComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PasswordToggleTestHostComponent],
      providers: [
        provideZonelessChangeDetection(),
        PasswordToggleTestTranslationService,
        {provide: NdwuTranslationService, useExisting: PasswordToggleTestTranslationService},
        {provide: NDWU_VALIDATION_PROCESSOR, useValue: () => null},
      ],
    }).compileComponents();
  });

  it('toggles input type and visible model on click', () => {
    const fixture = createFixture();
    const host = fixture.componentInstance;

    expect(getInput(fixture).type).toBe('password');
    expect(host.visible()).toBe(false);

    getToggle(fixture).click();
    fixture.detectChanges();

    expect(getInput(fixture).type).toBe('text');
    expect(host.visible()).toBe(true);
  });

  it('updates the input when visible is set externally', () => {
    const fixture = createFixture();

    fixture.componentInstance.visible.set(true);
    fixture.detectChanges();

    expect(getInput(fixture).type).toBe('text');
    expect(getToggle(fixture).getAttribute('aria-label')).toBe('en:Conceal');
  });

  it('updates icon and accessible label with visibility state and language', () => {
    const fixture = createFixture();
    const translation = TestBed.inject(PasswordToggleTestTranslationService);
    const button = getToggle(fixture);
    const iconUse = button.querySelector('use');

    expect(iconUse?.getAttribute('href')).toContain(NDWU_ICON_NAME.EYE_ON_S);
    expect(button.getAttribute('aria-label')).toBe('en:Reveal');
    expect(button.getAttribute('aria-controls')).toBe(getInput(fixture).id);
    expect(button.hasAttribute('aria-pressed')).toBe(false);

    fixture.componentInstance.visible.set(true);
    fixture.detectChanges();

    expect(iconUse?.getAttribute('href')).toContain(NDWU_ICON_NAME.EYE_OFF_S);
    expect(button.getAttribute('aria-label')).toBe('en:Conceal');

    translation.language = 'de';
    translation.onLangChange$.next('de');
    fixture.detectChanges();

    expect(button.getAttribute('aria-label')).toBe('de:Conceal');
  });

  it('uses the default translated label when a label input is empty', () => {
    const fixture = createFixture();
    const translation = TestBed.inject(PasswordToggleTestTranslationService);

    fixture.componentInstance.showLabel.set('');
    fixture.detectChanges();

    expect(getToggle(fixture).getAttribute('aria-label')).toBe('en:Show password');

    translation.language = 'de';
    translation.onLangChange$.next('de');
    fixture.detectChanges();

    expect(getToggle(fixture).getAttribute('aria-label')).toBe('de:Show password');
  });

  it('uses a non-submitting button inside a form', () => {
    const fixture = createFixture();
    const button = getToggle(fixture);

    expect(button.type).toBe('button');

    button.click();

    expect(fixture.componentInstance.submitCount).toBe(0);
  });

  it('prevents the default mousedown action', () => {
    const fixture = createFixture();
    const event = new MouseEvent('mousedown', {bubbles: true, cancelable: true});

    getToggle(fixture).dispatchEvent(event);

    expect(event.defaultPrevented).toBe(true);
  });

  it('tracks disabled attribute changes and reactive form disabled state', async () => {
    const fixture = createFixture();
    const input = getInput(fixture);
    const button = getToggle(fixture);

    input.setAttribute('disabled', '');
    await flushMutationObserver();
    fixture.detectChanges();
    expect(button.disabled).toBe(true);

    input.removeAttribute('disabled');
    await flushMutationObserver();
    fixture.detectChanges();
    expect(button.disabled).toBe(false);

    fixture.componentInstance.control.disable();
    fixture.detectChanges();
    await flushMutationObserver();
    fixture.detectChanges();
    expect(button.disabled).toBe(true);
  });

  it('remains enabled and works for a readonly input', () => {
    const fixture = createFixture();

    fixture.componentInstance.readonly.set(true);
    fixture.detectChanges();

    expect(getInput(fixture).readOnly).toBe(true);
    expect(getToggle(fixture).disabled).toBe(false);

    getToggle(fixture).click();
    fixture.detectChanges();

    expect(getInput(fixture).type).toBe('text');
  });

  it('adds input right padding and removes it when destroyed', () => {
    const fixture = createFixture();
    const input = getInput(fixture);
    const paddingClass = 'ndwu-form-field__input--has-right-icon';

    expect(input.classList.contains(paddingClass)).toBe(true);

    fixture.destroy();

    expect(input.classList.contains(paddingClass)).toBe(false);
  });

  it('moves right padding to the new input when for changes', () => {
    const fixture = TestBed.createComponent(PasswordToggleTargetChangeTestHostComponent);

    fixture.detectChanges();

    const inputs = (fixture.nativeElement as HTMLElement).querySelectorAll<HTMLInputElement>('input[ndwuInput]');
    const primary = inputs[0];
    const alternate = inputs[1];
    const paddingClass = 'ndwu-form-field__input--has-right-icon';

    expect(primary?.classList.contains(paddingClass)).toBe(true);
    expect(alternate?.classList.contains(paddingClass)).toBe(false);

    fixture.componentInstance.useAlternate.set(true);
    fixture.detectChanges();

    expect(primary?.classList.contains(paddingClass)).toBe(false);
    expect(alternate?.classList.contains(paddingClass)).toBe(true);
  });

  it('marks its form field wrapper as having a right icon', () => {
    const fixture = createFixture();
    const wrapper = (fixture.nativeElement as HTMLElement).querySelector('.ndwu-form-field__wrapper');

    expect(wrapper?.classList.contains('ndwu-form-field__wrapper--has-right-icon')).toBe(true);
  });

  it('marks an input-field wrapper when a custom right icon is present', () => {
    const fixture = TestBed.createComponent(InputFieldRightIconTestHostComponent);

    fixture.detectChanges();

    const wrapper = (fixture.nativeElement as HTMLElement).querySelector('.ndwu-form-field__wrapper');

    expect(wrapper?.classList.contains('ndwu-form-field__wrapper--has-right-icon')).toBe(true);
  });

  it('keeps both password field wrapper methods connected to input type', () => {
    const fixture = TestBed.createComponent(PasswordFieldWrappersTestHostComponent);

    fixture.detectChanges();

    const inputField = fixture.debugElement.query(By.directive(NdwuInputFieldComponent))
      .componentInstance as NdwuInputFieldComponent;
    const passwordField = fixture.debugElement.query(By.directive(NdwuPasswordInputFieldComponent))
      .componentInstance as NdwuPasswordInputFieldComponent;
    const inputs = (fixture.nativeElement as HTMLElement).querySelectorAll<HTMLInputElement>('input[ndwuInput]');

    inputField.togglePasswordVisibility();
    passwordField.setPasswordVisibility(true);
    fixture.detectChanges();

    expect(inputs[0]?.type).toBe('text');
    expect(inputs[1]?.type).toBe('text');

    fixture.componentInstance.strength.set('weak');
    fixture.detectChanges();

    expect(inputs[1]?.classList.contains('ndwu-form-field__input--invalid')).toBe(true);
    expect(inputs[1]?.classList.contains('ndwu-form-field__input--has-right-icon')).toBe(true);
  });
});
