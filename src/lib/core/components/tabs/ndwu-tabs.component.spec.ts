import {ChangeDetectionStrategy, Component, Injectable, provideZonelessChangeDetection, signal} from '@angular/core';
import {TestBed, type ComponentFixture} from '@angular/core/testing';
import {NdwuTranslationService} from '@ndw-ui-kit/core/l10n';
import {NEVER} from 'rxjs';
import {describe, expect, it, vi} from 'vitest';
import {NdwuTabsComponent} from './ndwu-tabs.component';
import {type NdwuTabItem} from './ndwu-tabs.types';

@Component({
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NdwuTabsComponent],
  template: `
    <ndwu-tabs
      [tabs]="tabs()"
      [selectedTabId]="selectedTabId()"
      (tabChange)="recordTabChange($event)"
    />
  `,
})
class TabsTestHostComponent {
  public readonly tabs = signal<NdwuTabItem[]>([
    {id: 'tab-1', label: 'First tab', panelId: 'panel-1'},
    {id: 'tab-2', label: 'Second tab'},
    {id: 'tab-3', label: 'Disabled tab', disabled: true},
    {id: 'tab-4', label: 'Fourth tab'},
    {id: 'tab-5', label: 'Fifth tab'},
  ]);
  public readonly selectedTabId = signal<string | null>('tab-2');
  public readonly tabChanges: string[] = [];

  public recordTabChange(tabId: string): void {
    this.tabChanges.push(tabId);
  }
}

@Injectable()
class TabsTestTranslationService extends NdwuTranslationService {
  public readonly onLangChange$ = NEVER;

  public instant(key: string, _params?: Record<string, unknown>): string {
    if (key.length === 0) {
      throw new Error('Translation key must not be empty');
    }

    return `translated:${key}`;
  }
}

const createFixture = (): ComponentFixture<TabsTestHostComponent> => {
  const fixture = TestBed.createComponent(TabsTestHostComponent);

  fixture.detectChanges();

  return fixture;
};

const getTabButtons = (fixture: ComponentFixture<TabsTestHostComponent>): HTMLButtonElement[] => {
  const hostElement: HTMLElement = fixture.nativeElement;

  return Array.from(hostElement.querySelectorAll<HTMLButtonElement>('button[ndwu-tab-item]'));
};

const getTabButton = (fixture: ComponentFixture<TabsTestHostComponent>, index: number): HTMLButtonElement => {
  const button = getTabButtons(fixture)[index];

  if (!button) {
    throw new Error(`Expected tab button at index ${index}`);
  }

  return button;
};

const expectOnlyTabStop = (fixture: ComponentFixture<TabsTestHostComponent>, expectedIndex: number): void => {
  const buttons = getTabButtons(fixture);

  expect(buttons.filter((button) => button.getAttribute('tabindex') === '0')).toHaveLength(1);

  for (const [index, button] of buttons.entries()) {
    expect(button.getAttribute('tabindex')).toBe(index === expectedIndex ? '0' : '-1');
  }
};

const dispatchKeyboardEvent = (
  fixture: ComponentFixture<TabsTestHostComponent>,
  index: number,
  init: KeyboardEventInit,
): KeyboardEvent => {
  const button = getTabButton(fixture, index);

  button.focus();

  const event = new KeyboardEvent('keydown', {bubbles: true, cancelable: true, ...init});

  button.dispatchEvent(event);
  fixture.detectChanges();

  return event;
};

describe('NdwuTabsComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TabsTestHostComponent],
      providers: [
        provideZonelessChangeDetection(),
        TabsTestTranslationService,
        {provide: NdwuTranslationService, useExisting: TabsTestTranslationService},
      ],
    }).compileComponents();
  });

  it('keeps one tab stop on the selected tab or first enabled tab', () => {
    const fixture = createFixture();
    const host = fixture.componentInstance;

    expectOnlyTabStop(fixture, 1);

    host.selectedTabId.set(null);
    fixture.detectChanges();
    expectOnlyTabStop(fixture, 0);

    host.selectedTabId.set('tab-3');
    fixture.detectChanges();
    expectOnlyTabStop(fixture, 0);
    expect(getTabButton(fixture, 2).getAttribute('tabindex')).toBe('-1');
  });

  it('moves ArrowRight to the next enabled tab and skips disabled tabs', () => {
    const fixture = createFixture();
    const event = dispatchKeyboardEvent(fixture, 1, {key: 'ArrowRight'});

    expect(event.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(getTabButton(fixture, 3));
    expectOnlyTabStop(fixture, 3);
  });

  it('moves ArrowLeft to the previous enabled tab and skips disabled tabs', () => {
    const fixture = createFixture();
    const event = dispatchKeyboardEvent(fixture, 3, {key: 'ArrowLeft'});

    expect(event.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(getTabButton(fixture, 1));
    expectOnlyTabStop(fixture, 1);
  });

  it('wraps ArrowRight from last tab to first enabled tab', () => {
    const fixture = createFixture();

    dispatchKeyboardEvent(fixture, 4, {key: 'ArrowRight'});

    expect(document.activeElement).toBe(getTabButton(fixture, 0));
    expectOnlyTabStop(fixture, 0);
  });

  it('wraps ArrowLeft from first tab to last enabled tab', () => {
    const fixture = createFixture();

    dispatchKeyboardEvent(fixture, 0, {key: 'ArrowLeft'});

    expect(document.activeElement).toBe(getTabButton(fixture, 4));
    expectOnlyTabStop(fixture, 4);
  });

  it('moves Home to first enabled tab and End to last enabled tab', () => {
    const fixture = createFixture();

    const homeEvent = dispatchKeyboardEvent(fixture, 4, {key: 'Home'});

    expect(homeEvent.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(getTabButton(fixture, 0));
    expectOnlyTabStop(fixture, 0);

    const endEvent = dispatchKeyboardEvent(fixture, 0, {key: 'End'});

    expect(endEvent.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(getTabButton(fixture, 4));
    expectOnlyTabStop(fixture, 4);
  });

  it('ignores modified navigation keys and keys outside navigation set', () => {
    const fixture = createFixture();
    const ignoredEvents = [
      {key: 'ArrowRight', shiftKey: true},
      {key: 'ArrowRight', altKey: true},
      {key: 'ArrowRight', ctrlKey: true},
      {key: 'ArrowRight', metaKey: true},
      {key: 'a'},
      {key: 'Escape'},
    ];

    for (const init of ignoredEvents) {
      const event = dispatchKeyboardEvent(fixture, 1, init);

      expect(event.defaultPrevented).toBe(false);
      expect(document.activeElement).toBe(getTabButton(fixture, 1));
      expectOnlyTabStop(fixture, 1);
    }
  });

  it('does not change selection or emit tabChange during keyboard navigation', () => {
    const fixture = createFixture();
    const buttons = getTabButtons(fixture);

    expect(buttons.map((button) => button.getAttribute('aria-selected'))).toEqual([
      'false',
      'true',
      'false',
      'false',
      'false',
    ]);

    dispatchKeyboardEvent(fixture, 1, {key: 'ArrowRight'});

    expect(fixture.componentInstance.tabChanges).toEqual([]);
    expect(buttons.map((button) => button.getAttribute('aria-selected'))).toEqual([
      'false',
      'true',
      'false',
      'false',
      'false',
    ]);
  });

  it('follows focus within the bar and restores tab stop to selected tab after focusout', () => {
    const fixture = createFixture();

    getTabButton(fixture, 4).focus();
    fixture.detectChanges();
    expectOnlyTabStop(fixture, 4);

    getTabButton(fixture, 1).focus();
    fixture.detectChanges();
    expectOnlyTabStop(fixture, 1);

    getTabButton(fixture, 3).focus();
    fixture.detectChanges();
    getTabButton(fixture, 3).dispatchEvent(
      new FocusEvent('focusout', {bubbles: true, relatedTarget: document.createElement('button')}),
    );
    fixture.detectChanges();
    expectOnlyTabStop(fixture, 1);

    getTabButton(fixture, 0).focus();
    fixture.detectChanges();
    getTabButton(fixture, 0).dispatchEvent(new FocusEvent('focusout', {bubbles: true}));
    fixture.detectChanges();
    expectOnlyTabStop(fixture, 1);
  });

  it('ignores keydown dispatched on a disabled tab without throwing', () => {
    const fixture = createFixture();
    const disabledTab = getTabButton(fixture, 2);

    disabledTab.focus();

    const event = new KeyboardEvent('keydown', {key: 'ArrowRight', bubbles: true, cancelable: true});

    expect(() => disabledTab.dispatchEvent(event)).not.toThrow();
    fixture.detectChanges();
    expect(event.defaultPrevented).toBe(false);
    expectOnlyTabStop(fixture, 1);
  });

  it('emits tabChange for enabled click and ignores disabled click', () => {
    const fixture = createFixture();
    const buttons = getTabButtons(fixture);

    buttons[0]?.click();
    buttons[2]?.click();

    expect(fixture.componentInstance.tabChanges).toEqual(['tab-1']);
  });

  it('prevents mousedown on disabled tab only', () => {
    const fixture = createFixture();
    const disabledEvent = new MouseEvent('mousedown', {bubbles: true, cancelable: true});
    const enabledEvent = new MouseEvent('mousedown', {bubbles: true, cancelable: true});

    getTabButton(fixture, 2).dispatchEvent(disabledEvent);
    getTabButton(fixture, 1).dispatchEvent(enabledEvent);

    expect(disabledEvent.defaultPrevented).toBe(true);
    expect(enabledEvent.defaultPrevented).toBe(false);
  });

  it('sets title from visible text without aria-label and sets aria-controls only with panelId', () => {
    const fixture = createFixture();
    const buttons = getTabButtons(fixture);

    for (const button of buttons) {
      expect(button.getAttribute('aria-label')).toBeNull();
      expect(button.getAttribute('title')).toBe(button.textContent?.trim());
    }

    expect(buttons[0]?.getAttribute('aria-controls')).toBe('panel-1');
    expect(buttons[1]?.hasAttribute('aria-controls')).toBe(false);
  });

  it('renders empty label without translation and translates non-empty label', () => {
    const fixture = createFixture();
    const translation = TestBed.inject(TabsTestTranslationService);
    const instantSpy = vi.spyOn(translation, 'instant');

    fixture.componentInstance.tabs.set([
      {id: 'empty', label: ''},
      {id: 'visible', label: 'visible.label'},
    ]);
    fixture.detectChanges();

    const buttons = getTabButtons(fixture);

    expect(buttons[0]?.textContent?.trim()).toBe('');
    expect(buttons[1]?.textContent?.trim()).toBe('translated:visible.label');
    expect(instantSpy).toHaveBeenCalledTimes(1);
    expect(instantSpy).toHaveBeenCalledWith('visible.label');
  });
});
