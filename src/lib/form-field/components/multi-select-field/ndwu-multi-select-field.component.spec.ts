import {ChangeDetectionStrategy, Component, provideZonelessChangeDetection} from '@angular/core';
import {BreakpointObserver, type BreakpointState} from '@angular/cdk/layout';
import {FormControl, ReactiveFormsModule} from '@angular/forms';
import {type ComponentFixture, TestBed} from '@angular/core/testing';
import {BehaviorSubject} from 'rxjs';
import {NdwuOptionTemplateDirective} from '@ndw-ui-kit/core';
import {
  openPanel,
  restoreMultiSelectBrowserApis,
  stubMultiSelectBrowserApis,
} from '../../../core/components/multi-select/ndwu-multi-select.spec-helpers';
import {NdwuMultiSelectFieldComponent} from './ndwu-multi-select-field.component';

interface MultiSelectOptionTemplateItem {
  value: string;
  label: string;
  code: string;
  hidden?: boolean;
}

@Component({
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, NdwuMultiSelectFieldComponent, NdwuOptionTemplateDirective],
  template: `
    <ndwu-multi-select-field [options]="opts" [formControl]="ctrl">
      <ng-template
        [ndwuOptionTemplate]="opts"
        let-option
        let-raw="raw"
        let-label="label"
        let-selected="selected"
      >
        <span class="custom">{{ raw?.code }}|{{ label }}|{{ selected }}</span>
      </ng-template>
    </ndwu-multi-select-field>
  `,
})
class MultiSelectFieldOptionTemplateTestHostComponent {
  public readonly opts: readonly MultiSelectOptionTemplateItem[] = [
    {value: 'h', label: 'H', code: 'hh', hidden: true},
    {value: 'a', label: 'A', code: 'aa'},
    {value: 'b', label: 'B', code: 'bb'},
  ];

  public readonly ctrl = new FormControl<string[]>(['a']);
}

interface MultiSelectOption {
  value: string;
  label: string;
  disabled?: boolean;
  hidden?: boolean;
}

@Component({
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, NdwuMultiSelectFieldComponent],
  template: `
    <ndwu-multi-select-field [options]="opts" [formControl]="ctrl" />
  `,
})
class MultiSelectFieldSelectAllTestHostComponent {
  public opts: readonly MultiSelectOption[] = [
    {value: 'a', label: 'A'},
    {value: 'b', label: 'B', disabled: true},
    {value: 'c', label: 'C', disabled: true},
    {value: 'd', label: 'D'},
    {value: 'e', label: 'E', hidden: true},
  ];

  public readonly ctrl = new FormControl<string[]>([], {nonNullable: true});
}

@Component({
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, NdwuMultiSelectFieldComponent],
  template: `
    <ndwu-multi-select-field
      readonly
      label="Countries"
      [options]="opts"
      [formControl]="ctrl"
    />
  `,
})
class MultiSelectFieldReadonlyTestHostComponent {
  public readonly opts: readonly MultiSelectOption[] = [{value: 'de', label: 'Germany'}];
  public readonly ctrl = new FormControl<string[]>(['de'], {nonNullable: true});
}

const disabledOptionTestOptions: readonly MultiSelectOption[] = [
  {value: 'a', label: 'A'},
  {value: 'b', label: 'B', disabled: true},
  {value: 'c', label: 'C'},
];

async function createSelectAllFixture(
  initialValue: string[],
  options?: readonly MultiSelectOption[],
): Promise<ComponentFixture<MultiSelectFieldSelectAllTestHostComponent>> {
  const fixture = TestBed.createComponent(MultiSelectFieldSelectAllTestHostComponent);

  if (options) {
    fixture.componentInstance.opts = options;
  }

  fixture.componentInstance.ctrl.setValue(initialValue);
  fixture.detectChanges();
  await openPanel(fixture);

  return fixture;
}

function getSelectAllInput(): HTMLInputElement {
  const input = document.body.querySelector<HTMLInputElement>('.ndwu-multi-select__select-all input');

  if (!input) {
    throw new Error('Select all checkbox input not found.');
  }

  return input;
}

async function setSelectAllChecked<T>(fixture: ComponentFixture<T>, checked: boolean): Promise<HTMLInputElement> {
  const input = getSelectAllInput();

  input.checked = checked;
  input.dispatchEvent(new Event('change', {bubbles: true}));
  fixture.detectChanges();
  await fixture.whenStable();

  return input;
}

async function confirmSelection<T>(fixture: ComponentFixture<T>): Promise<void> {
  const button = document.body.querySelector<HTMLButtonElement>('.ndwu-multi-select__footer button');

  if (!button) {
    throw new Error('Confirm button not found.');
  }

  button.click();
  fixture.detectChanges();
  await fixture.whenStable();
}

describe('NdwuMultiSelectFieldComponent option template', () => {
  beforeEach(() => {
    stubMultiSelectBrowserApis(false);

    TestBed.configureTestingModule({
      imports: [MultiSelectFieldOptionTemplateTestHostComponent],
      providers: [provideZonelessChangeDetection()],
    });
  });

  afterEach(() => {
    restoreMultiSelectBrowserApis();
  });

  it('renders custom content beside the checkbox and updates selected context', async () => {
    const fixture = TestBed.createComponent(MultiSelectFieldOptionTemplateTestHostComponent);

    fixture.detectChanges();
    await openPanel(fixture);

    const options = [...document.body.querySelectorAll<HTMLElement>('ndwu-styled-option')];

    expect(options).toHaveLength(2);
    expect(options.every((option) => option.querySelector('.ndwu-multi-select__option-checkbox ndwu-checkbox')))
      .toBe(true);
    expect([...document.body.querySelectorAll<HTMLElement>('.custom')].map((element) => element.textContent?.trim()))
      .toEqual(['aa|A|true', 'bb|B|false']);

    const secondOption = options.at(1);

    if (!secondOption) {
      throw new Error('Second select option not found.');
    }

    secondOption.click();
    fixture.detectChanges();
    await fixture.whenStable();

    const secondCustomOption = [...document.body.querySelectorAll<HTMLElement>('.custom')].at(1);

    expect(secondCustomOption?.textContent?.trim()).toBe('bb|B|true');
  });
});

describe('NdwuMultiSelectFieldComponent disabled option selection', () => {
  beforeEach(() => {
    stubMultiSelectBrowserApis(false);

    TestBed.configureTestingModule({
      imports: [MultiSelectFieldSelectAllTestHostComponent],
      providers: [provideZonelessChangeDetection()],
    });
  });

  afterEach(() => {
    restoreMultiSelectBrowserApis();
  });

  it('does not change the value when the disabled option element is clicked', async () => {
    const fixture = await createSelectAllFixture([], disabledOptionTestOptions);

    const disabledOption = document.body.querySelectorAll<HTMLElement>('ndwu-styled-option').item(1);

    disabledOption.click();
    fixture.detectChanges();
    await fixture.whenStable();

    expect(fixture.componentInstance.ctrl.value).toEqual([]);
  });

  it('does not change the value when the disabled option label is clicked', async () => {
    const fixture = await createSelectAllFixture([], disabledOptionTestOptions);

    const disabledOptionLabel = document.body
      .querySelectorAll<HTMLElement>('ndwu-styled-option')
      .item(1)
      .querySelector<HTMLElement>('.ndwu-multi-select__option-label');

    if (!disabledOptionLabel) {
      throw new Error('Disabled multi-select option label not found.');
    }

    disabledOptionLabel.click();
    fixture.detectChanges();
    await fixture.whenStable();

    expect(fixture.componentInstance.ctrl.value).toEqual([]);
  });

  it('skips a disabled option with ArrowDown and selects the next enabled option with Enter', async () => {
    const fixture = await createSelectAllFixture(['a'], disabledOptionTestOptions);

    const trigger = (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>(
      '.ndwu-multi-select__trigger',
    );
    const [optionA, optionB, optionC] = [...document.body.querySelectorAll<HTMLElement>('ndwu-styled-option')];

    if (!trigger || !optionA || !optionB || !optionC) {
      throw new Error('Multi-select field trigger or options not found.');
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

    expect(fixture.componentInstance.ctrl.value).toEqual(['a', 'c']);
    expect(fixture.componentInstance.ctrl.value).not.toContain('b');
  });
});

describe('NdwuMultiSelectFieldComponent select all', () => {
  beforeEach(() => {
    stubMultiSelectBrowserApis(true);

    TestBed.configureTestingModule({
      imports: [MultiSelectFieldSelectAllTestHostComponent],
      providers: [provideZonelessChangeDetection()],
    });
  });

  afterEach(() => {
    restoreMultiSelectBrowserApis();
  });

  it('disables the option checkbox when the option is disabled', async () => {
    await createSelectAllFixture([]);

    const options = [...document.body.querySelectorAll<HTMLElement>('ndwu-styled-option')];
    const enabledOptionInput = options[0]?.querySelector<HTMLInputElement>('ndwu-checkbox input');
    const disabledOptionInput = options[1]?.querySelector<HTMLInputElement>('ndwu-checkbox input');

    expect(enabledOptionInput?.disabled).toBe(false);
    expect(disabledOptionInput?.disabled).toBe(true);
  });

  it('adds interactive values while preserving disabled selection and order', async () => {
    const fixture = await createSelectAllFixture(['c']);
    const selectAllInput = await setSelectAllChecked(fixture, true);
    const optionCheckboxes = [
      ...document.body.querySelectorAll<HTMLInputElement>('ndwu-styled-option ndwu-checkbox input'),
    ];

    expect(optionCheckboxes.map((input) => input.checked)).toEqual([true, false, true, true]);
    expect(selectAllInput.checked).toBe(true);

    await confirmSelection(fixture);

    expect(fixture.componentInstance.ctrl.value).toEqual(['c', 'a', 'd']);
  });

  it('removes only interactive values when unchecked', async () => {
    const fixture = await createSelectAllFixture(['a', 'c', 'e']);

    await setSelectAllChecked(fixture, false);
    await confirmSelection(fixture);

    expect(fixture.componentInstance.ctrl.value).toEqual(['c', 'e']);
  });

  it('preserves unknown values when unchecked', async () => {
    const fixture = await createSelectAllFixture(['unknown']);

    await setSelectAllChecked(fixture, false);
    await confirmSelection(fixture);

    expect(fixture.componentInstance.ctrl.value).toEqual(['unknown']);
  });

  it('checks select all when every interactive value is selected', async () => {
    await createSelectAllFixture(['a', 'd']);

    const selectAllInput = getSelectAllInput();

    expect(selectAllInput.checked).toBe(true);
    expect(selectAllInput.indeterminate).toBe(false);
  });

  it('marks select all indeterminate for partial interactive selection', async () => {
    await createSelectAllFixture(['a']);

    const selectAllInput = getSelectAllInput();

    expect(selectAllInput.checked).toBe(false);
    expect(selectAllInput.indeterminate).toBe(true);
  });

  it('stays determinate when only disabled values are selected', async () => {
    await createSelectAllFixture(['c']);

    const selectAllInput = getSelectAllInput();

    expect(selectAllInput.checked).toBe(false);
    expect(selectAllInput.indeterminate).toBe(false);
  });

  it('stays determinate when no interactive options exist', async () => {
    await createSelectAllFixture(['b'], [
      {value: 'b', label: 'B', disabled: true},
      {value: 'e', label: 'E', hidden: true},
    ]);

    const selectAllInput = getSelectAllInput();

    expect(selectAllInput.checked).toBe(false);
    expect(selectAllInput.indeterminate).toBe(false);
  });
});

describe('NdwuMultiSelectFieldComponent readonly state', () => {
  beforeEach(() => {
    stubMultiSelectBrowserApis(false);

    TestBed.configureTestingModule({
      imports: [MultiSelectFieldReadonlyTestHostComponent, NdwuMultiSelectFieldComponent],
      providers: [provideZonelessChangeDetection()],
    });
  });

  afterEach(() => {
    restoreMultiSelectBrowserApis();
  });

  it('marks readonly field frame and blocks opening', async () => {
    const fixture = TestBed.createComponent(MultiSelectFieldReadonlyTestHostComponent);

    fixture.detectChanges();

    const trigger = (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>(
      '.ndwu-multi-select__trigger',
    );
    const wrapper = (fixture.nativeElement as HTMLElement).querySelector('.ndwu-form-field__wrapper');

    if (!trigger) {
      throw new Error('Multi-select field trigger not found.');
    }

    trigger.click();
    trigger.dispatchEvent(new KeyboardEvent('keydown', {key: 'ArrowDown', bubbles: true}));
    fixture.detectChanges();
    await fixture.whenStable();

    expect(wrapper?.classList.contains('ndwu-form-field__wrapper--readonly')).toBe(true);
    expect(trigger.getAttribute('aria-readonly')).toBe('true');
    expect(trigger.getAttribute('aria-expanded')).not.toBe('true');
  });

  it('closes open panel when readonly becomes true', async () => {
    const fixture = TestBed.createComponent(NdwuMultiSelectFieldComponent);

    fixture.componentRef.setInput('options', [{value: 'de', label: 'Germany'}]);
    fixture.componentRef.setInput('label', 'Countries');

    fixture.detectChanges();
    await openPanel(fixture);

    const trigger = (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>(
      '.ndwu-multi-select__trigger',
    );

    if (!trigger) {
      throw new Error('Multi-select field trigger not found.');
    }

    expect(trigger.getAttribute('aria-expanded')).toBe('true');

    fixture.componentRef.setInput('readonly', true);
    fixture.detectChanges();
    await fixture.whenStable();

    expect(trigger.getAttribute('aria-expanded')).not.toBe('true');
  });
});

describe('NdwuMultiSelectFieldComponent CVA', () => {
  beforeEach(() => {
    stubMultiSelectBrowserApis(false);

    TestBed.configureTestingModule({
      imports: [MultiSelectFieldSelectAllTestHostComponent],
      providers: [provideZonelessChangeDetection()],
    });
  });

  afterEach(() => {
    restoreMultiSelectBrowserApis();
  });

  it('updates the form value on desktop and stays pristine on mobile confirm without changes', async () => {
    const viewport = new BehaviorSubject<BreakpointState>({matches: false, breakpoints: {}});

    TestBed.overrideProvider(BreakpointObserver, {
      useValue: {
        observe: () => viewport.asObservable(),
        isMatched: () => viewport.value.matches,
      },
    });

    const desktopFixture = TestBed.createComponent(MultiSelectFieldSelectAllTestHostComponent);

    desktopFixture.detectChanges();
    await openPanel(desktopFixture);

    document.body
      .querySelectorAll<HTMLElement>('ndwu-styled-option')
      .item(0)
      .click();
    desktopFixture.detectChanges();
    await desktopFixture.whenStable();

    expect(desktopFixture.componentInstance.ctrl.value).toEqual(['a']);
    expect(desktopFixture.componentInstance.ctrl.dirty).toBe(true);

    desktopFixture.destroy();
    viewport.next({matches: true, breakpoints: {}});

    const mobileFixture = TestBed.createComponent(MultiSelectFieldSelectAllTestHostComponent);

    mobileFixture.detectChanges();
    await openPanel(mobileFixture);
    await confirmSelection(mobileFixture);

    expect(mobileFixture.componentInstance.ctrl.value).toEqual([]);
    expect(mobileFixture.componentInstance.ctrl.pristine).toBe(true);
  });
});
