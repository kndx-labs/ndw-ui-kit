import {ChangeDetectionStrategy, Component, provideZonelessChangeDetection, signal, viewChild} from '@angular/core';
import {type ComponentFixture, TestBed} from '@angular/core/testing';
import {
  NdwuFloatingLabelComponent,
  NdwuFormFieldComponent,
  type NdwuOption,
  NdwuOptionTemplateDirective,
} from '@ndw-ui-kit/core';
import {NdwuSelectComponent} from './ndwu-select.component';

@Component({
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NdwuFloatingLabelComponent, NdwuFormFieldComponent, NdwuSelectComponent],
  template: `
    <ndwu-form-field>
      <ndwu-floating-label label="Choose" />
      <ndwu-select
        [options]="options"
        [value]="value()"
        [placeholder]="placeholder()"
        [disabled]="disabled()"
        [readonly]="readonly()"
        [name]="name()"
        [ariaLabelledby]="formField()?.labelId() ?? null"
        (valueChange)="values.push($event)"
        (blurred)="onBlurred()"
      />
    </ndwu-form-field>
  `,
})
class SelectTestHostComponent {
  public readonly options: readonly NdwuOption[] = [
    {value: 'a', label: 'A'},
    {value: 'b', label: 'B'},
    {value: 0, label: 'Zero'},
  ];

  public readonly formField = viewChild(NdwuFormFieldComponent);
  public readonly value = signal<string | number | null>('a');
  public readonly placeholder = signal('Choose one');
  public readonly disabled = signal(false);
  public readonly readonly = signal(false);
  public readonly name = signal('');
  public readonly values: (string | number)[] = [];
  public blurCount = 0;

  public onBlurred(): void {
    this.blurCount += 1;
  }
}

@Component({
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NdwuFloatingLabelComponent, NdwuFormFieldComponent, NdwuOptionTemplateDirective, NdwuSelectComponent],
  template: `
    <ndwu-form-field>
      <ndwu-floating-label label="Choose" />
      <ndwu-select
        [options]="options"
        [value]="'a'"
      >
        <ng-template
          [ndwuOptionTemplate]="options"
          let-option
          let-raw="raw"
          let-label="label"
        >
          <span class="content-template">{{ raw?.code }}|{{ label }}</span>
        </ng-template>
      </ndwu-select>
    </ndwu-form-field>
  `,
})
class ContentOptionTemplateTestHostComponent {
  public readonly options = [
    {value: 'a', label: 'A', code: 'aa'},
    {value: 'b', label: 'B', code: 'bb'},
  ];
}

@Component({
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NdwuFloatingLabelComponent, NdwuFormFieldComponent, NdwuSelectComponent],
  template: `
    <ng-template #inputTemplate let-option>
      <span class="input-template">{{ option.label }} custom</span>
    </ng-template>
    <ndwu-form-field>
      <ndwu-floating-label label="Choose" />
      <ndwu-select
        [options]="options"
        [value]="'a'"
        [optionTemplate]="inputTemplate"
      />
    </ndwu-form-field>
  `,
})
class InputOptionTemplateTestHostComponent {
  public readonly options: readonly NdwuOption[] = [
    {value: 'a', label: 'A'},
    {value: 'b', label: 'B'},
  ];
}

class TestResizeObserver implements ResizeObserver {
  constructor(_callback: ResizeObserverCallback) {}

  public observe(_target: Element, _options?: ResizeObserverOptions): void {}

  public unobserve(_target: Element): void {}

  public disconnect(): void {}
}

const originalScrollIntoView = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'scrollIntoView');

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

async function openPanel<T>(fixture: ComponentFixture<T>): Promise<HTMLElement> {
  const trigger = (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>('.ndwu-select__trigger');

  if (!trigger) {
    throw new Error('Select trigger not found.');
  }

  trigger.click();
  fixture.detectChanges();
  await fixture.whenStable();

  if (trigger.getAttribute('aria-expanded') !== 'true') {
    trigger.dispatchEvent(new KeyboardEvent('keydown', {key: 'ArrowDown', bubbles: true}));
    fixture.detectChanges();
    await fixture.whenStable();
  }

  return trigger;
}

function configureTestBed(host: typeof SelectTestHostComponent): void {
  vi.stubGlobal('ResizeObserver', TestResizeObserver);
  vi.stubGlobal('matchMedia', createMatchMedia(false));
  Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', {
    configurable: true,
    value: vi.fn(),
  });

  TestBed.configureTestingModule({
    imports: [host],
    providers: [provideZonelessChangeDetection()],
  });
}

describe('NdwuSelectComponent', () => {
  beforeEach(() => configureTestBed(SelectTestHostComponent));

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();

    if (originalScrollIntoView) {
      Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', originalScrollIntoView);
    } else {
      Reflect.deleteProperty(HTMLElement.prototype, 'scrollIntoView');
    }
  });

  it('renders the bound value and does not emit when the input changes', () => {
    const fixture = TestBed.createComponent(SelectTestHostComponent);

    fixture.detectChanges();
    fixture.componentInstance.value.set('b');
    fixture.detectChanges();

    const triggerText = (fixture.nativeElement as HTMLElement).querySelector('.ndwu-select__trigger-text');

    expect(triggerText?.textContent?.trim()).toBe('B');
    expect(fixture.componentInstance.values).toEqual([]);
  });

  it('shows and emits user selection without changing the host value', async () => {
    const fixture = TestBed.createComponent(SelectTestHostComponent);
    const trigger = await openPanel(fixture);
    const option = [...document.body.querySelectorAll<HTMLElement>('ndwu-styled-option')]
      .find((element) => element.textContent?.trim() === 'B');

    if (!option) {
      throw new Error('Option B not found.');
    }

    option.click();
    fixture.detectChanges();
    await fixture.whenStable();

    expect((fixture.nativeElement as HTMLElement).querySelector('.ndwu-select__trigger-text')?.textContent?.trim())
      .toBe('B');
    expect(fixture.componentInstance.value()).toBe('a');
    expect(fixture.componentInstance.values).toEqual(['b']);
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
  });

  it('replaces user selection display when the host value changes', async () => {
    const fixture = TestBed.createComponent(SelectTestHostComponent);

    fixture.detectChanges();

    const trigger = await openPanel(fixture);
    const option = [...document.body.querySelectorAll<HTMLElement>('ndwu-styled-option')]
      .find((element) => element.textContent?.trim() === 'B');

    if (!option) {
      throw new Error('Option B not found.');
    }

    option.click();
    fixture.detectChanges();
    await fixture.whenStable();

    expect((fixture.nativeElement as HTMLElement).querySelector('.ndwu-select__trigger-text')?.textContent?.trim())
      .toBe('B');

    fixture.componentInstance.value.set(0);
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).querySelector('.ndwu-select__trigger-text')?.textContent?.trim())
      .toBe('Zero');
    expect(fixture.componentInstance.values).toEqual(['b']);
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
  });

  it('emits blurred when trigger blurs with panel closed', () => {
    const fixture = TestBed.createComponent(SelectTestHostComponent);

    fixture.detectChanges();

    const trigger = (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>('.ndwu-select__trigger');

    trigger?.focus();
    trigger?.blur();

    expect(fixture.componentInstance.blurCount).toBe(1);
  });

  it('emits blurred when the panel closes', async () => {
    const fixture = TestBed.createComponent(SelectTestHostComponent);
    const trigger = await openPanel(fixture);

    trigger.dispatchEvent(new KeyboardEvent('keydown', {key: 'Escape', bubbles: true}));
    fixture.detectChanges();
    await fixture.whenStable();

    expect(fixture.componentInstance.blurCount).toBe(1);
  });

  it('treats null and empty string as empty, while zero renders its option label', () => {
    const fixture = TestBed.createComponent(SelectTestHostComponent);

    fixture.componentInstance.value.set(null);
    fixture.detectChanges();

    let triggerText = (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>('.ndwu-select__trigger-text');

    expect(triggerText?.textContent?.trim()).toBe('Choose one');
    expect(triggerText?.classList).toContain('ndwu-select__trigger-text--placeholder');

    fixture.componentInstance.value.set('');
    fixture.detectChanges();
    triggerText = (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>('.ndwu-select__trigger-text');
    expect(triggerText?.textContent?.trim()).toBe('Choose one');

    fixture.componentInstance.value.set(0);
    fixture.detectChanges();
    triggerText = (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>('.ndwu-select__trigger-text');
    expect(triggerText?.textContent?.trim()).toBe('Zero');
    expect(triggerText?.classList).not.toContain('ndwu-select__trigger-text--placeholder');
  });

  it('keeps readonly trigger focusable and blocks opening by click and keyboard', () => {
    const fixture = TestBed.createComponent(SelectTestHostComponent);

    fixture.componentInstance.readonly.set(true);
    fixture.detectChanges();

    const trigger = (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>('.ndwu-select__trigger');

    trigger?.focus();
    trigger?.click();
    trigger?.dispatchEvent(new KeyboardEvent('keydown', {key: 'ArrowDown', bubbles: true}));
    trigger?.dispatchEvent(new KeyboardEvent('keydown', {key: 'Enter', bubbles: true}));
    fixture.detectChanges();

    expect(trigger?.tabIndex).toBeGreaterThanOrEqual(0);
    expect(trigger?.getAttribute('aria-readonly')).toBe('true');
    expect(trigger?.getAttribute('aria-expanded')).toBe('false');
    expect(fixture.componentInstance.values).toEqual([]);
  });

  it('does not open when disabled', () => {
    const fixture = TestBed.createComponent(SelectTestHostComponent);

    fixture.componentInstance.disabled.set(true);
    fixture.detectChanges();

    const trigger = (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>('.ndwu-select__trigger');

    trigger?.click();
    trigger?.dispatchEvent(new KeyboardEvent('keydown', {key: 'ArrowDown', bubbles: true}));
    fixture.detectChanges();

    expect(trigger?.getAttribute('aria-disabled')).toBe('true');
    expect(trigger?.getAttribute('aria-expanded')).toBe('false');
  });

  it('renders a named hidden input that tracks selection and disabled state', async () => {
    const fixture = TestBed.createComponent(SelectTestHostComponent);

    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).querySelector('input[type="hidden"]')).toBeNull();

    fixture.componentInstance.name.set('choice');
    fixture.detectChanges();

    let hiddenInput = (fixture.nativeElement as HTMLElement).querySelector<HTMLInputElement>('input[type="hidden"]');

    expect(hiddenInput?.name).toBe('choice');
    expect(hiddenInput?.value).toBe('a');

    const trigger = await openPanel(fixture);
    const option = [...document.body.querySelectorAll<HTMLElement>('ndwu-styled-option')]
      .find((element) => element.textContent?.trim() === 'B');

    if (!option) {
      throw new Error('Option B not found.');
    }

    option.click();
    fixture.detectChanges();
    await fixture.whenStable();
    hiddenInput = (fixture.nativeElement as HTMLElement).querySelector<HTMLInputElement>('input[type="hidden"]');
    expect(hiddenInput?.value).toBe('b');

    fixture.componentInstance.disabled.set(true);
    fixture.detectChanges();
    expect(hiddenInput?.disabled).toBe(true);
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
  });

  it('uses the frame label id and floats the label while the panel is open', async () => {
    const fixture = TestBed.createComponent(SelectTestHostComponent);
    const trigger = await openPanel(fixture);
    const label = (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>('.ndwu-form-field__label');
    const frame = fixture.componentInstance.formField();

    expect(label?.classList).toContain('ndwu-form-field__label--floating');
    expect(trigger.getAttribute('aria-labelledby')).toBe(frame?.labelId());
  });
});

describe('NdwuSelectComponent option templates', () => {
  beforeEach(() => {
    vi.stubGlobal('ResizeObserver', TestResizeObserver);
    vi.stubGlobal('matchMedia', createMatchMedia(false));
    Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', {
      configurable: true,
      value: vi.fn(),
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();

    if (originalScrollIntoView) {
      Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', originalScrollIntoView);
    } else {
      Reflect.deleteProperty(HTMLElement.prototype, 'scrollIntoView');
    }
  });

  it('uses an option template provided as content', async () => {
    TestBed.configureTestingModule({
      imports: [ContentOptionTemplateTestHostComponent],
      providers: [provideZonelessChangeDetection()],
    });

    const fixture = TestBed.createComponent(ContentOptionTemplateTestHostComponent);

    fixture.detectChanges();

    const trigger = (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>('.ndwu-select__trigger');

    trigger?.click();
    fixture.detectChanges();
    await fixture.whenStable();

    expect(document.body.querySelector('.content-template')?.textContent?.trim()).toBe('aa|A');
  });

  it('uses an option template provided through the input', async () => {
    TestBed.configureTestingModule({
      imports: [InputOptionTemplateTestHostComponent],
      providers: [provideZonelessChangeDetection()],
    });

    const fixture = TestBed.createComponent(InputOptionTemplateTestHostComponent);

    fixture.detectChanges();

    const trigger = (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>('.ndwu-select__trigger');

    trigger?.click();
    fixture.detectChanges();
    await fixture.whenStable();

    expect(document.body.querySelector('.input-template')?.textContent?.trim()).toBe('A custom');
  });
});
