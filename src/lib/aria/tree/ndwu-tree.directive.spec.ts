import {ChangeDetectionStrategy, Component, DebugElement, provideZonelessChangeDetection, signal} from '@angular/core';
import {type ComponentFixture, TestBed} from '@angular/core/testing';
import {NdwuTreeDirective} from './ndwu-tree.directive';
import {NdwuTreeItemDirective} from './ndwu-tree-item.directive';

interface Row {
  value: string;
  label: string;
  level: number;
  posInSet: number;
  setSize: number;
  expandable?: boolean;
  expanded?: boolean;
  disabled?: boolean;
  loading?: boolean;
}

const ROWS: readonly Row[] = [
  {value: 'a', label: 'Alpha', level: 1, posInSet: 1, setSize: 3, expandable: true, expanded: true},
  {value: 'a1', label: 'Apple', level: 2, posInSet: 1, setSize: 2},
  {value: 'a2', label: 'Berry', level: 2, posInSet: 2, setSize: 2, expandable: true},
  {value: 'b', label: 'Bravo', level: 1, posInSet: 2, setSize: 3, expandable: true, disabled: true},
  {value: 'c', label: 'Charlie', level: 1, posInSet: 3, setSize: 3},
];

const KEY_CODES: Record<string, number> = {
  "ArrowLeft": 37,
  "ArrowUp": 38,
  "ArrowRight": 39,
  "ArrowDown": 40,
  "Home": 36,
  "End": 35,
  "Enter": 13,
  ' ': 32,
};

@Component({
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NdwuTreeDirective, NdwuTreeItemDirective],
  template: `
    <div ndwuTree [(values)]="values">
      @for (row of rows(); track row.value) {
        <div
          ndwuTreeItem
          [value]="row.value"
          [label]="row.label"
          [level]="row.level"
          [posInSet]="row.posInSet"
          [setSize]="row.setSize"
          [expandable]="row.expandable ?? false"
          [expanded]="row.expanded ?? false"
          [disabled]="row.disabled ?? false"
          [loading]="row.loading ?? false"
          (expandedChange)="toggles.push([row.value, $event])"
        ><input class="inner" /></div>
      }
    </div>
    <button class="outside">Outside</button>
  `,
})
class TreeTestHostComponent {
  public readonly rows = signal<readonly Row[]>(ROWS);
  public readonly values = signal<readonly string[]>([]);
  public readonly toggles: [string, boolean][] = [];
}

describe('ndwuTree and ndwuTreeItem', () => {
  let fixture: ComponentFixture<TreeTestHostComponent>;
  let host: TreeTestHostComponent;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [TreeTestHostComponent],
      providers: [provideZonelessChangeDetection()],
    });
    fixture = TestBed.createComponent(TreeTestHostComponent);
    host = fixture.componentInstance;
    fixture.detectChanges();
  });

  function row(value: string): HTMLElement {
    const directiveElement = fixture.debugElement.queryAll((debugElement) => {
      return debugElement.injector.get(NdwuTreeItemDirective, null)?.value() === value;
    })[0];

    if (!directiveElement) {
      throw new Error(`Tree row ${value} not found.`);
    }

    return directiveElement.nativeElement as HTMLElement;
  }

  function setRow(value: string, patch: Partial<Row>): void {
    host.rows.update((rows) => rows.map((candidate) => candidate.value === value ? {...candidate, ...patch} : candidate));
    fixture.detectChanges();
  }

  function press(key: string, init: KeyboardEventInit = {}): KeyboardEvent {
    const event = new KeyboardEvent('keydown', {
      bubbles: true,
      cancelable: true,
      key,
      ...init,
    });

    Object.defineProperty(event, 'keyCode', {value: KEY_CODES[key] ?? key.toUpperCase().charCodeAt(0)});
    document.activeElement?.dispatchEvent(event);
    fixture.detectChanges();

    return event;
  }

  function tabStops(): string[] {
    return fixture.debugElement.queryAll((debugElement: DebugElement) => {
      const element = debugElement.nativeElement as HTMLElement;

      return element.getAttribute('tabindex') === '0'
        && debugElement.injector.get(NdwuTreeItemDirective, null) !== null;
    }).map((debugElement) => {
      const item = debugElement.injector.get(NdwuTreeItemDirective) as NdwuTreeItemDirective<string>;

      return item.value();
    });
  }

  function focused(): string | null {
    const activeElement = document.activeElement;
    const item = fixture.debugElement.queryAll((debugElement: DebugElement) => {
      const element = debugElement.nativeElement as HTMLElement;

      return element === activeElement;
    })[0]?.injector.get(NdwuTreeItemDirective, null);

    return (item as NdwuTreeItemDirective<string> | null)?.value() ?? null;
  }

  function outside(): HTMLElement {
    const element = (fixture.nativeElement as HTMLElement).querySelector('.outside');

    if (!(element instanceof HTMLElement)) {
      throw new Error('Outside button not found.');
    }

    return element;
  }

  function innerInput(value: string): HTMLInputElement {
    const input = row(value).querySelector('input.inner');

    if (!(input instanceof HTMLInputElement)) {
      throw new Error(`Input inside tree row ${value} not found.`);
    }

    return input;
  }

  function attrs(element: HTMLElement, names: string[]): (string | null)[] {
    return names.map((name) => element.getAttribute(name));
  }

  it('sets tree roles and attributes', () => {
    expect(attrs(row('a'), ['role', 'aria-level', 'aria-posinset', 'aria-setsize', 'aria-expanded', 'aria-selected']))
      .toEqual(['treeitem', '1', '1', '3', 'true', 'false']);
    expect(row('a1').hasAttribute('aria-expanded')).toBe(false);
    expect(row('b').getAttribute('aria-disabled')).toBe('true');
    setRow('a2', {loading: true});
    expect(row('a2').getAttribute('aria-busy')).toBe('true');
  });

  it('starts the tab stop at the selected row, else at the first enabled one', () => {
    expect(tabStops()).toEqual(['a']);
    setRow('a', {disabled: true});
    expect(tabStops()).toEqual(['a1']);
    host.values.set(['c']);
    fixture.detectChanges();
    expect(tabStops()).toEqual(['c']);
    expect(focused()).toBeNull();
  });

  it('moves with arrows, Home and End through disabled rows without wrapping', () => {
    row('a2').focus();
    press('ArrowDown');
    expect(focused()).toBe('b');
    press('End');
    press('ArrowDown');
    expect(focused()).toBe('c');
    press('Home');
    press('ArrowUp');
    expect(focused()).toBe('a');
    expect(tabStops()).toEqual(['a']);
  });

  it('expands, enters, collapses and leaves with Right and Left', () => {
    row('a').focus();
    press('ArrowRight');
    expect(focused()).toBe('a1');
    expect(press('ArrowRight').defaultPrevented).toBe(true);
    press('ArrowDown');
    press('ArrowRight');
    expect(host.toggles).toEqual([['a2', true]]);
    press('ArrowLeft');
    expect(focused()).toBe('a');
    press('ArrowLeft');
    expect(host.toggles).toEqual([['a2', true], ['a', false]]);
  });

  it.each([
    ['disabled', false],
    ['disabled', true],
    ['loading', false],
    ['loading', true],
  ] as const)('%s row, expanded=%s: does not toggle, Left goes to the parent', (state, expanded) => {
    setRow('a2', {[state]: true, expanded});
    row('a2').focus();
    press('ArrowRight');
    expect(focused()).toBe('a2');
    press('ArrowLeft');
    expect(focused()).toBe('a');
    expect(host.toggles).toEqual([]);
  });

  it.each(['loading', 'disabled'] as const)('moves to a visible child of an expanded %s row', (state) => {
    host.rows.update((rows) => rows.flatMap((candidate) => {
      if (candidate.value !== 'a2') {
        return [candidate];
      }

      return [
        {...candidate, expanded: true, [state]: true},
        {value: 'a2child', label: 'Child', level: 3, posInSet: 1, setSize: 1},
      ];
    }));
    fixture.detectChanges();
    row('a2').focus();
    press('ArrowRight');
    expect(focused()).toBe('a2child');
  });

  it('selects with Enter, Space and click, but not disabled rows', () => {
    row('a1').focus();
    press('Enter');
    expect(host.values()).toEqual(['a1']);
    press('ArrowDown');
    expect(press(' ').defaultPrevented).toBe(true);
    expect(host.values()).toEqual(['a2']);
    press('ArrowDown');
    press('Enter');
    row('b').click();
    expect(host.values()).toEqual(['a2']);
    row('c').click();
    expect(host.values()).toEqual(['c']);
  });

  it('leaves modified keys and keys from inner controls alone', () => {
    row('a').focus();

    for (const init of [{altKey: true}, {ctrlKey: true}, {metaKey: true}]) {
      expect(press('ArrowLeft', init).defaultPrevented).toBe(false);
      expect(press('Enter', init).defaultPrevented).toBe(false);
    }

    innerInput('a').focus();
    expect(press('ArrowLeft').defaultPrevented).toBe(false);
    expect(press(' ').defaultPrevented).toBe(false);
    expect(host.toggles).toEqual([]);
    expect(host.values()).toEqual([]);
  });

  it('keeps one tab stop without taking focus when the active row disappears', () => {
    row('a2').focus();
    outside().focus();
    host.rows.update((rows) => rows.filter(({value}) => value !== 'a2'));
    fixture.detectChanges();
    expect(tabStops()).toEqual(['a']);
    expect(document.activeElement).toBe(outside());
    row('a').focus();
    press('ArrowDown');
    expect(focused()).toBe('a1');
  });

  it('finds rows by typing and forgets the letters when focus leaves', () => {
    vi.useFakeTimers();
    row('a').focus();
    press('c');
    vi.advanceTimersByTime(200);
    expect(focused()).toBe('c');
    press('a');
    outside().focus();
    vi.advanceTimersByTime(200);
    expect(document.activeElement).toBe(outside());
  });

  it('finds rows with Shift, but not with Ctrl+Shift', () => {
    vi.useFakeTimers();
    row('a').focus();
    press('C', {ctrlKey: true, shiftKey: true});
    vi.advanceTimersByTime(200);
    expect(focused()).toBe('a');
    press('C', {shiftKey: true});
    vi.advanceTimersByTime(200);
    expect(focused()).toBe('c');
  });

  it('cancels typeahead when focus moves to a control inside a row', () => {
    vi.useFakeTimers();
    row('a').focus();
    press('c');

    const input = innerInput('c');

    input.focus();
    vi.advanceTimersByTime(200);
    expect(document.activeElement).toBe(input);
  });

  afterEach(() => {
    vi.useRealTimers();
  });
});
