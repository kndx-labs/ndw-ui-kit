import {ChangeDetectionStrategy, Component, provideZonelessChangeDetection} from '@angular/core';
import {FormControl, ReactiveFormsModule} from '@angular/forms';
import {type ComponentFixture, TestBed} from '@angular/core/testing';
import {type NdwuOption, NdwuOptionTemplateDirective} from '@ndw-ui-kit/core';
import {NdwuSelectFieldComponent} from './ndwu-select-field.component';

@Component({
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, NdwuSelectFieldComponent],
  template: `
    <ndwu-select-field [options]="opts" [formControl]="ctrl" />
  `,
})
class SelectFieldTestHostComponent {
  public opts: NdwuOption[] = [
    {value: 'a', label: 'A'},
    {value: 'b', label: 'B', variant: 'danger'},
    {value: 'c', label: 'C', disabled: true},
  ];

  public readonly ctrl = new FormControl<string | number>('a');
}

@Component({
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, NdwuSelectFieldComponent],
  template: `
    <ndwu-select-field
      [options]="opts"
      [formControl]="ctrl"
      [label]="label"
      [placeholder]="placeholder"
    />
  `,
})
class SelectFieldZeroValueTestHostComponent {
  public readonly opts: NdwuOption[] = [
    {value: 0, label: 'Zero'},
    {value: 1, label: 'One'},
  ];

  public label = 'Label';
  public placeholder = '';
  public readonly ctrl = new FormControl<string | number | null | undefined>(0);
}

interface SelectOptionTemplateItem {
  value: string;
  label: string;
  code: string;
  hidden?: boolean;
}

@Component({
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, NdwuSelectFieldComponent, NdwuOptionTemplateDirective],
  template: `
    <ndwu-select-field [options]="opts" [formControl]="ctrl">
      <ng-template
        [ndwuOptionTemplate]="opts"
        let-option
        let-raw="raw"
        let-label="label"
        let-selected="selected"
      >
        <span class="custom">{{ raw?.code }}|{{ label }}|{{ selected }}</span>
      </ng-template>
    </ndwu-select-field>
  `,
})
class SelectFieldOptionTemplateTestHostComponent {
  public readonly opts: readonly SelectOptionTemplateItem[] = [
    {value: 'h', label: 'H', code: 'hh', hidden: true},
    {value: 'a', label: 'A', code: 'aa'},
    {value: 'b', label: 'B', code: 'zz'},
  ];

  public readonly ctrl = new FormControl<string | number>('a');
}

@Component({
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, NdwuSelectFieldComponent],
  template: `
    <ndwu-select-field
      readonly
      label="Country"
      [options]="opts"
      [formControl]="ctrl"
    />
  `,
})
class SelectFieldReadonlyTestHostComponent {
  public readonly opts: readonly NdwuOption[] = [{value: 'de', label: 'Germany'}];
  public readonly ctrl = new FormControl<string>('de');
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

async function openPanel<T>(fixture: ComponentFixture<T>): Promise<void> {
  const trigger = (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>('.ndwu-select__trigger');

  if (!trigger) {
    throw new Error('Select field trigger not found.');
  }

  trigger.click();
  fixture.detectChanges();
  await fixture.whenStable();

  if (trigger.getAttribute('aria-expanded') !== 'true') {
    trigger.dispatchEvent(new KeyboardEvent('keydown', {key: 'ArrowDown', bubbles: true}));
    fixture.detectChanges();
    await fixture.whenStable();
  }
}

async function selectOption<T>(fixture: ComponentFixture<T>, label: string): Promise<void> {
  await openPanel(fixture);

  const option = [...document.body.querySelectorAll<HTMLElement>('ndwu-styled-option')]
    .find((element) => element.textContent?.trim() === label);

  if (!option) {
    throw new Error(`Option ${label} not found.`);
  }

  option.click();
  fixture.detectChanges();
  await fixture.whenStable();
}

describe('NdwuSelectFieldComponent option state', () => {
  beforeEach(() => {
    vi.stubGlobal('ResizeObserver', TestResizeObserver);
    vi.stubGlobal('matchMedia', createMatchMedia(false));
    Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', {
      configurable: true,
      value: vi.fn(),
    });

    TestBed.configureTestingModule({
      imports: [SelectFieldReadonlyTestHostComponent, SelectFieldTestHostComponent],
      providers: [provideZonelessChangeDetection()],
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

  it('renders danger and disabled options with their respective state', async () => {
    const fixture = TestBed.createComponent(SelectFieldTestHostComponent);

    fixture.detectChanges();
    await openPanel(fixture);

    const options = document.body.querySelectorAll<HTMLElement>('ndwu-styled-option');

    expect(options).toHaveLength(3);
    expect(options.item(1).classList).toContain('ndwu-styled-option--danger');
    expect(options.item(2).getAttribute('aria-disabled')).toBe('true');
    expect(options.item(2).classList).toContain('ndwu-styled-option--disabled');
  });

  it('keeps the option label as content when no custom template is provided', async () => {
    const fixture = TestBed.createComponent(SelectFieldTestHostComponent);

    fixture.detectChanges();
    await openPanel(fixture);

    const options = document.body.querySelectorAll<HTMLElement>('ndwu-styled-option');

    expect(options.item(0).textContent?.trim()).toBe('A');
  });

  it('shows FormControl value after it changes following user selection', async () => {
    const fixture = TestBed.createComponent(SelectFieldTestHostComponent);

    fixture.detectChanges();
    await selectOption(fixture, 'B');

    expect(fixture.componentInstance.ctrl.value).toBe('b');
    expect((fixture.nativeElement as HTMLElement).querySelector('.ndwu-select__trigger-text')?.textContent?.trim())
      .toBe('B');

    fixture.componentInstance.ctrl.setValue('a');
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).querySelector('.ndwu-select__trigger-text')?.textContent?.trim())
      .toBe('A');
  });

  it('shows empty display after FormControl reset following user selection', async () => {
    const fixture = TestBed.createComponent(SelectFieldTestHostComponent);

    fixture.detectChanges();
    await selectOption(fixture, 'B');

    expect(fixture.componentInstance.ctrl.value).toBe('b');

    fixture.componentInstance.ctrl.reset();
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).querySelector('.ndwu-select__trigger-text')?.textContent?.trim())
      .toBe('');
  });

  it('shows FormControl reset value following user selection', async () => {
    const fixture = TestBed.createComponent(SelectFieldTestHostComponent);

    fixture.detectChanges();
    await selectOption(fixture, 'B');

    expect(fixture.componentInstance.ctrl.value).toBe('b');

    fixture.componentInstance.ctrl.reset('a');
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).querySelector('.ndwu-select__trigger-text')?.textContent?.trim())
      .toBe('A');
  });

  it('marks readonly field frame and blocks opening', async () => {
    const fixture = TestBed.createComponent(SelectFieldReadonlyTestHostComponent);

    fixture.detectChanges();

    const trigger = (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>('.ndwu-select__trigger');
    const wrapper = (fixture.nativeElement as HTMLElement).querySelector('.ndwu-form-field__wrapper');

    if (!trigger) {
      throw new Error('Select field trigger not found.');
    }

    trigger.click();
    trigger.dispatchEvent(new KeyboardEvent('keydown', {key: 'ArrowDown', bubbles: true}));
    fixture.detectChanges();
    await fixture.whenStable();

    expect(wrapper?.classList.contains('ndwu-form-field__wrapper--readonly')).toBe(true);
    expect(trigger.getAttribute('aria-expanded')).not.toBe('true');
  });
});

describe('NdwuSelectFieldComponent disabled option selection', () => {
  beforeEach(() => {
    vi.stubGlobal('ResizeObserver', TestResizeObserver);
    vi.stubGlobal('matchMedia', createMatchMedia(false));
    Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', {
      configurable: true,
      value: vi.fn(),
    });

    TestBed.configureTestingModule({
      imports: [SelectFieldTestHostComponent],
      providers: [provideZonelessChangeDetection()],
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

  it('keeps the current value and panel open when a disabled option is clicked', async () => {
    const fixture = TestBed.createComponent(SelectFieldTestHostComponent);

    fixture.componentInstance.opts = [
      {value: 'a', label: 'A'},
      {value: 'b', label: 'B', disabled: true},
      {value: 'c', label: 'C'},
    ];
    fixture.detectChanges();
    await openPanel(fixture);

    const trigger = (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>('.ndwu-select__trigger');
    const disabledOption = document.body.querySelectorAll<HTMLElement>('ndwu-styled-option').item(1);

    if (!trigger) {
      throw new Error('Select field trigger not found.');
    }

    disabledOption.click();
    fixture.detectChanges();
    await fixture.whenStable();

    expect(fixture.componentInstance.ctrl.value).toBe('a');
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
  });

  it('skips a disabled option with ArrowDown and selects the next enabled option with Enter', async () => {
    const fixture = TestBed.createComponent(SelectFieldTestHostComponent);

    fixture.componentInstance.opts = [
      {value: 'a', label: 'A'},
      {value: 'b', label: 'B', disabled: true},
      {value: 'c', label: 'C'},
    ];
    fixture.detectChanges();
    await openPanel(fixture);

    const trigger = (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>('.ndwu-select__trigger');
    const [optionA, optionB, optionC] = [...document.body.querySelectorAll<HTMLElement>('ndwu-styled-option')];

    if (!trigger || !optionA || !optionB || !optionC) {
      throw new Error('Select field trigger or options not found.');
    }

    trigger.dispatchEvent(new KeyboardEvent('keydown', {key: 'ArrowDown', keyCode: 40, bubbles: true}));
    fixture.detectChanges();
    await fixture.whenStable();

    expect(trigger.getAttribute('aria-activedescendant')).toBe(optionA.id);

    trigger.dispatchEvent(new KeyboardEvent('keydown', {key: 'ArrowDown', keyCode: 40, bubbles: true}));
    fixture.detectChanges();
    await fixture.whenStable();

    expect(trigger.getAttribute('aria-activedescendant')).toBe(optionC.id);

    trigger.dispatchEvent(new KeyboardEvent('keydown', {key: 'Enter', bubbles: true}));
    fixture.detectChanges();
    await fixture.whenStable();

    expect(fixture.componentInstance.ctrl.value).toBe('c');
  });
});

describe('NdwuSelectFieldComponent option template', () => {
  beforeEach(() => {
    vi.stubGlobal('ResizeObserver', TestResizeObserver);
    vi.stubGlobal('matchMedia', createMatchMedia(false));
    Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', {
      configurable: true,
      value: vi.fn(),
    });

    TestBed.configureTestingModule({
      imports: [SelectFieldOptionTemplateTestHostComponent],
      providers: [provideZonelessChangeDetection()],
    });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();

    if (originalScrollIntoView) {
      Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', originalScrollIntoView);
    } else {
      Reflect.deleteProperty(HTMLElement.prototype, 'scrollIntoView');
    }
  });

  it('provides normalized, raw, localized-label, and selected values while matching typeahead by label', async () => {
    const fixture = TestBed.createComponent(SelectFieldOptionTemplateTestHostComponent);

    fixture.detectChanges();
    await openPanel(fixture);

    const customContent = [...document.body.querySelectorAll<HTMLElement>('.custom')];

    expect(customContent.map((element) => element.textContent?.trim())).toEqual(['aa|A|true', 'zz|B|false']);

    const trigger = (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>('.ndwu-select__trigger');
    const optionB = [...document.body.querySelectorAll<HTMLElement>('.custom')]
      .find((content) => content.textContent?.startsWith('zz|'))
      ?.closest<HTMLElement>('ndwu-styled-option');

    if (!trigger || !optionB) {
      throw new Error('Select field trigger or option B not found.');
    }

    expect(trigger.getAttribute('aria-activedescendant')).not.toBe(optionB.id);

    vi.useFakeTimers();

    const activeOptionBeforeTypeahead = trigger.getAttribute('aria-activedescendant');

    trigger.dispatchEvent(new KeyboardEvent('keydown', {key: 'z', bubbles: true}));
    fixture.detectChanges();

    vi.advanceTimersByTime(201);
    fixture.detectChanges();

    expect(trigger.getAttribute('aria-activedescendant')).toBe(activeOptionBeforeTypeahead);

    trigger.dispatchEvent(new KeyboardEvent('keydown', {key: 'b', bubbles: true}));
    fixture.detectChanges();
    vi.advanceTimersByTime(201);
    fixture.detectChanges();

    expect(trigger.getAttribute('aria-activedescendant')).toBe(optionB.id);
  });
});

describe('NdwuSelectFieldComponent zero value', () => {
  beforeEach(() => {
    vi.stubGlobal('ResizeObserver', TestResizeObserver);
    vi.stubGlobal('matchMedia', createMatchMedia(false));
    Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', {
      configurable: true,
      value: vi.fn(),
    });

    TestBed.configureTestingModule({
      imports: [SelectFieldZeroValueTestHostComponent],
      providers: [provideZonelessChangeDetection()],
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

  it('renders option zero as selected text and floats label without placeholder', () => {
    const fixture = TestBed.createComponent(SelectFieldZeroValueTestHostComponent);

    fixture.detectChanges();

    const hostElement = fixture.nativeElement as HTMLElement;
    const triggerText = hostElement.querySelector<HTMLElement>('.ndwu-select__trigger-text');
    const label = hostElement.querySelector<HTMLElement>('.ndwu-form-field__label');

    expect(triggerText?.textContent?.trim()).toBe('Zero');
    expect(triggerText?.classList).not.toContain('ndwu-select__trigger-text--placeholder');
    expect(label?.classList).toContain('ndwu-form-field__label--floating');
  });

  it.each([null, undefined, ''])(
    'shows placeholder when value is %s',
    (value) => {
      const fixture = TestBed.createComponent(SelectFieldZeroValueTestHostComponent);

      fixture.componentInstance.placeholder = 'Choose one';
      fixture.componentInstance.ctrl.setValue(value);
      fixture.detectChanges();

      const hostElement = fixture.nativeElement as HTMLElement;
      const triggerText = hostElement.querySelector<HTMLElement>('.ndwu-select__trigger-text');

      expect(triggerText?.textContent?.trim()).toBe('Choose one');
      expect(triggerText?.classList).toContain('ndwu-select__trigger-text--placeholder');
    },
  );

  it('marks option zero selected when panel opens', async () => {
    const fixture = TestBed.createComponent(SelectFieldZeroValueTestHostComponent);

    fixture.detectChanges();
    await openPanel(fixture);

    const zeroOption = [...document.body.querySelectorAll<HTMLElement>('ndwu-styled-option')]
      .find((option) => option.textContent?.trim() === 'Zero');

    expect(zeroOption?.getAttribute('aria-selected')).toBe('true');
  });
});
