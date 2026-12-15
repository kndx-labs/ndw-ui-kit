import {ChangeDetectionStrategy, Component, provideZonelessChangeDetection, signal} from '@angular/core';
import {type ComponentFixture, TestBed} from '@angular/core/testing';
import {
  NdwuAutocompleteComponent,
  type NdwuControl,
  NdwuControlProviderDirective,
  NdwuFloatingLabelComponent,
  NdwuFormFieldComponent,
  NdwuInputDirective,
  type NdwuOption,
  NdwuSelectComponent,
  NdwuTextareaComponent,
} from '@ndw-ui-kit/core';

@Component({
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    NdwuAutocompleteComponent,
    NdwuFloatingLabelComponent,
    NdwuFormFieldComponent,
    NdwuInputDirective,
    NdwuSelectComponent,
    NdwuTextareaComponent,
  ],
  template: `
    <ndwu-form-field>
      <ndwu-floating-label label="Input" />
      <input ndwuInput readonly />
    </ndwu-form-field>
    <ndwu-form-field>
      <ndwu-floating-label label="Textarea" />
      <ndwu-textarea [readonly]="true" />
    </ndwu-form-field>
    <ndwu-form-field>
      <ndwu-floating-label label="Autocomplete" />
      <ndwu-autocomplete [readonly]="true" />
    </ndwu-form-field>
    <ndwu-form-field>
      <ndwu-floating-label label="Select" />
      <ndwu-select [readonly]="true" />
    </ndwu-form-field>
  `,
})
class ReadonlyControlsTestHostComponent {}

@Component({
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NdwuFloatingLabelComponent, NdwuFormFieldComponent, NdwuInputDirective],
  template: `
    <ndwu-form-field [readonly]="true">
      <ndwu-floating-label label="Frame readonly" />
      <input ndwuInput />
    </ndwu-form-field>
  `,
})
class FrameReadonlyTestHostComponent {}

@Component({
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NdwuFloatingLabelComponent, NdwuFormFieldComponent, NdwuSelectComponent],
  template: `
    <ndwu-form-field>
      @if (showLabel) {
        <ndwu-floating-label label="Select label" />
      }
      <ndwu-select
        [options]="options"
        [ariaLabel]="ariaLabel"
        [ariaLabelledby]="explicitLabelledby"
      />
    </ndwu-form-field>
  `,
})
class SelectLabelTestHostComponent {
  public showLabel = true;
  public ariaLabel = '';
  public explicitLabelledby: string | null = null;
  public readonly options: readonly NdwuOption[] = [];
}

@Component({
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NdwuControlProviderDirective, NdwuFormFieldComponent],
  template: `
    <ndwu-form-field>
      <div [ndwuControlProvider]="control"></div>
    </ndwu-form-field>
  `,
})
class ControlProviderTestHostComponent {
  public readonly control: NdwuControl = {
    id: 'provided-control',
    focused: signal(false),
    preferredWidth: signal(172),
    empty: true,
    disabled: false,
    readonly: signal(true),
    hasRightIcon: true,
  };
}

class TestResizeObserver implements ResizeObserver {
  constructor(_callback: ResizeObserverCallback) {}

  public observe(_target: Element, _options?: ResizeObserverOptions): void {}

  public unobserve(_target: Element): void {}

  public disconnect(): void {}
}

function createMatchMedia(matches: boolean): (query: string) => MediaQueryList {
  return (query) => ({
    matches,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => true,
  } as MediaQueryList);
}

function getSelectTrigger<T>(fixture: ComponentFixture<T>): HTMLElement {
  const trigger = (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>('.ndwu-select__trigger');

  if (!trigger) {
    throw new Error('Select trigger not found.');
  }

  return trigger;
}

describe('NdwuFormFieldComponent control state integration', () => {
  beforeEach(() => {
    vi.stubGlobal('ResizeObserver', TestResizeObserver);
    vi.stubGlobal('matchMedia', createMatchMedia(false));

    TestBed.configureTestingModule({
      imports: [
        ControlProviderTestHostComponent,
        FrameReadonlyTestHostComponent,
        ReadonlyControlsTestHostComponent,
        SelectLabelTestHostComponent,
      ],
      providers: [provideZonelessChangeDetection()],
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('sets readonly frame state from each readonly control', () => {
    const fixture = TestBed.createComponent(ReadonlyControlsTestHostComponent);

    fixture.detectChanges();

    const wrappers = (fixture.nativeElement as HTMLElement).querySelectorAll('.ndwu-form-field__wrapper');

    expect(wrappers).toHaveLength(4);
    expect([...wrappers].every((wrapper) => wrapper.classList.contains('ndwu-form-field__wrapper--readonly')))
      .toBe(true);
  });

  it('keeps readonly state when set on the frame', () => {
    const fixture = TestBed.createComponent(FrameReadonlyTestHostComponent);

    fixture.detectChanges();

    expect(
      (fixture.nativeElement as HTMLElement)
        .querySelector('.ndwu-form-field__wrapper')
        ?.classList.contains('ndwu-form-field__wrapper--readonly'),
    ).toBe(true);
  });

  it('forwards readonly, preferredWidth and hasRightIcon from the control provider', () => {
    const fixture = TestBed.createComponent(ControlProviderTestHostComponent);

    fixture.detectChanges();

    const field = (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>('.ndwu-form-field');
    const wrapper = (fixture.nativeElement as HTMLElement).querySelector('.ndwu-form-field__wrapper');

    expect(field?.style.width).toBe('172px');
    expect(wrapper?.classList.contains('ndwu-form-field__wrapper--readonly')).toBe(true);
    expect(wrapper?.classList.contains('ndwu-form-field__wrapper--has-right-icon')).toBe(true);
  });

  it('links select trigger to the nearest form-field label without explicit ariaLabelledby', () => {
    const fixture = TestBed.createComponent(SelectLabelTestHostComponent);

    fixture.detectChanges();

    const label = (fixture.nativeElement as HTMLElement).querySelector('label');

    expect(getSelectTrigger(fixture).getAttribute('aria-labelledby')).toBe(label?.id);
  });

  it('does not set aria-labelledby when form-field has no label', () => {
    const fixture = TestBed.createComponent(SelectLabelTestHostComponent);

    fixture.componentInstance.showLabel = false;
    fixture.detectChanges();

    expect(getSelectTrigger(fixture).hasAttribute('aria-labelledby')).toBe(false);
  });

  it('uses explicit ariaLabelledby before the form-field label', () => {
    const fixture = TestBed.createComponent(SelectLabelTestHostComponent);

    fixture.componentInstance.explicitLabelledby = 'explicit-label';
    fixture.detectChanges();

    expect(getSelectTrigger(fixture).getAttribute('aria-labelledby')).toBe('explicit-label');
  });

  it('uses ariaLabel instead of the form-field label', () => {
    const fixture = TestBed.createComponent(SelectLabelTestHostComponent);

    fixture.componentInstance.ariaLabel = 'Custom name';
    fixture.detectChanges();

    const trigger = getSelectTrigger(fixture);

    expect(trigger.getAttribute('aria-label')).toBe('Custom name');
    expect(trigger.hasAttribute('aria-labelledby')).toBe(false);
  });

  it('keeps explicit ariaLabelledby when ariaLabel is set', () => {
    const fixture = TestBed.createComponent(SelectLabelTestHostComponent);

    fixture.componentInstance.ariaLabel = 'Custom name';
    fixture.componentInstance.explicitLabelledby = 'explicit-label';
    fixture.detectChanges();

    expect(getSelectTrigger(fixture).getAttribute('aria-labelledby')).toBe('explicit-label');
  });
});
