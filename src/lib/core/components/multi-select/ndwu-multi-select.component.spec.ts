import {ChangeDetectionStrategy, Component, input as inputSignal, provideZonelessChangeDetection} from '@angular/core';
import {type ComponentFixture, TestBed} from '@angular/core/testing';
import {NdwuMultiSelectComponent, NdwuMultiSelectDisplayDirective, type NdwuOption} from '@ndw-ui-kit/core';
import {openPanel, restoreMultiSelectBrowserApis, stubMultiSelectBrowserApis} from './ndwu-multi-select.spec-helpers';

const OPTIONS: readonly NdwuOption[] = [
  {value: 'a', label: 'Alpha'},
  {value: 'b', label: 'Beta'},
  {value: 'c', label: 'Gamma'},
];

@Component({
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NdwuMultiSelectComponent, NdwuMultiSelectDisplayDirective],
  template: `
    <ndwu-multi-select [options]="options" [value]="['a', 'b']">
      <ng-template
        ndwuMultiSelectDisplay
        let-selectedOptions="selectedOptions"
        let-empty="empty"
      >
        <span class="custom-display">{{ selectedOptions.length }}:{{ empty }}</span>
      </ng-template>
    </ndwu-multi-select>
  `,
})
class MultiSelectDisplayTestHostComponent {
  public readonly options = OPTIONS;
}

@Component({
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NdwuMultiSelectComponent],
  template: `<ndwu-multi-select [options]="options" [value]="getSelected()" />`,
})
class MultiSelectFreshValueTestHostComponent {
  public readonly options = OPTIONS;
  public readonly selectedValues = inputSignal<(string | number)[]>(['a']);

  public getSelected(): (string | number)[] {
    return [...this.selectedValues()];
  }
}

async function createMultiSelectFixture(
  value: (string | number)[] = [],
): Promise<ComponentFixture<NdwuMultiSelectComponent<unknown>>> {
  const fixture = TestBed.createComponent(NdwuMultiSelectComponent);

  fixture.componentRef.setInput('options', OPTIONS);
  fixture.componentRef.setInput('value', value);
  fixture.detectChanges();
  await fixture.whenStable();

  return fixture;
}

function getTrigger<T>(fixture: ComponentFixture<T>): HTMLElement {
  const trigger = (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>('.ndwu-multi-select__trigger');

  if (!trigger) {
    throw new Error('Multi-select trigger not found.');
  }

  return trigger;
}

function getOptions(): HTMLElement[] {
  return [...document.body.querySelectorAll<HTMLElement>('ndwu-styled-option')];
}

async function clickOption<T>(fixture: ComponentFixture<T>, index: number): Promise<void> {
  const option = getOptions()[index];

  if (!option) {
    throw new Error(`Multi-select option ${index} not found.`);
  }

  option.click();
  fixture.detectChanges();
  await fixture.whenStable();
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

describe('NdwuMultiSelectComponent', () => {
  beforeEach(() => {
    stubMultiSelectBrowserApis(false);

    TestBed.configureTestingModule({
      imports: [NdwuMultiSelectComponent, MultiSelectDisplayTestHostComponent],
      providers: [provideZonelessChangeDetection()],
    });
  });

  afterEach(() => {
    restoreMultiSelectBrowserApis();
  });

  it('applies each desktop toggle immediately and keeps panel open', async () => {
    const fixture = await createMultiSelectFixture(['a']);
    const emitted: (string | number)[][] = [];

    fixture.componentInstance.valueChange.subscribe((value) => emitted.push(value));
    await openPanel(fixture);
    await clickOption(fixture, 1);

    expect(emitted).toEqual([['a', 'b']]);
    expect(getTrigger(fixture).getAttribute('aria-expanded')).toBe('true');
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Alpha, Beta');
  });

  it('keeps mobile changes as a draft until confirm and discards draft on close', async () => {
    stubMultiSelectBrowserApis(true);

    const fixture = await createMultiSelectFixture(['a']);
    const emitted: (string | number)[][] = [];

    fixture.componentInstance.valueChange.subscribe((value) => emitted.push(value));
    await openPanel(fixture);
    await clickOption(fixture, 1);

    expect(emitted).toEqual([]);
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Alpha');
    expect(getOptions()[1]?.querySelector<HTMLInputElement>('ndwu-checkbox input')?.checked).toBe(true);

    const closeButton = document.body.querySelector<HTMLButtonElement>('.ndwu-multi-select__panel-close');

    if (!closeButton) {
      throw new Error('Mobile close button not found.');
    }

    closeButton.click();
    fixture.detectChanges();
    await fixture.whenStable();

    expect(getTrigger(fixture).getAttribute('aria-expanded')).not.toBe('true');

    await openPanel(fixture);

    expect(getOptions()[1]?.querySelector<HTMLInputElement>('ndwu-checkbox input')?.checked).toBe(false);

    await clickOption(fixture, 1);
    await confirmSelection(fixture);

    expect(emitted).toEqual([['a', 'b']]);
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Alpha, Beta');
  });

  it('keeps mobile draft when parent returns equal values on each change detection', async () => {
    stubMultiSelectBrowserApis(true);

    const fixture = TestBed.createComponent(MultiSelectFreshValueTestHostComponent);

    fixture.detectChanges();
    await fixture.whenStable();
    await openPanel(fixture);
    expect(document.body.querySelector('.ndwu-multi-select__panel-close')).not.toBeNull();
    await clickOption(fixture, 1);

    expect(getOptions()[1]?.querySelector<HTMLInputElement>('ndwu-checkbox input')?.checked).toBe(true);
    fixture.componentRef.setInput('selectedValues', ['a']);
    fixture.detectChanges();
    await fixture.whenStable();

    expect(getOptions()[1]?.querySelector<HTMLInputElement>('ndwu-checkbox input')?.checked).toBe(true);
  });

  it('replaces open mobile draft when value changes outside', async () => {
    stubMultiSelectBrowserApis(true);

    const fixture = await createMultiSelectFixture(['a']);

    await openPanel(fixture);
    await clickOption(fixture, 1);

    fixture.componentRef.setInput('value', ['c']);
    fixture.detectChanges();
    await fixture.whenStable();

    const options = getOptions();

    expect(options[0]?.querySelector<HTMLInputElement>('ndwu-checkbox input')?.checked).toBe(false);
    expect(options[1]?.querySelector<HTMLInputElement>('ndwu-checkbox input')?.checked).toBe(false);
    expect(options[2]?.querySelector<HTMLInputElement>('ndwu-checkbox input')?.checked).toBe(true);
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Gamma');
  });

  it('does not emit on mobile confirm when draft contains same values in different order', async () => {
    stubMultiSelectBrowserApis(true);

    const fixture = await createMultiSelectFixture(['a', 'b']);
    const emitted: (string | number)[][] = [];

    fixture.componentInstance.valueChange.subscribe((value) => emitted.push(value));
    await openPanel(fixture);
    await clickOption(fixture, 0);
    await clickOption(fixture, 0);
    await confirmSelection(fixture);

    expect(emitted).toEqual([]);
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Alpha, Beta');
  });

  it('emits applied value before blurred when mobile confirm closes panel', async () => {
    stubMultiSelectBrowserApis(true);

    const fixture = await createMultiSelectFixture(['a']);
    const events: string[] = [];

    fixture.componentInstance.valueChange.subscribe(() => events.push('valueChange'));
    fixture.componentInstance.blurred.subscribe(() => events.push('blurred'));
    await openPanel(fixture);
    await clickOption(fixture, 1);
    await confirmSelection(fixture);

    expect(events).toEqual(['valueChange', 'blurred']);
  });

  it('renders one disabled-aware hidden input per selected value', async () => {
    const fixture = await createMultiSelectFixture(['a', 2]);

    fixture.componentRef.setInput('name', 'selection');
    fixture.componentRef.setInput('disabled', true);
    fixture.detectChanges();

    const inputs = [
      ...(fixture.nativeElement as HTMLElement).querySelectorAll<HTMLInputElement>('input[type="hidden"]'),
    ];

    expect(inputs.map((input) => [input.name, input.value, input.disabled])).toEqual([
      ['selection', 'a', true],
      ['selection', '2', true],
    ]);
  });

  it('renders custom trigger display from shared directive context', () => {
    const fixture = TestBed.createComponent(MultiSelectDisplayTestHostComponent);

    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).querySelector('.custom-display')?.textContent?.trim()).toBe(
      '2:false',
    );
  });
});
