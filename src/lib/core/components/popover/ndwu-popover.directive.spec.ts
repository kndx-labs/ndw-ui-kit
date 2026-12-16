import {ChangeDetectionStrategy, Component, provideZonelessChangeDetection, signal} from '@angular/core';
import {type ComponentFixture, TestBed} from '@angular/core/testing';
import {By} from '@angular/platform-browser';
import {NdwuPopoverTriggerDirective} from '@ndw-ui-kit/core/popover';
import type {NdwuPopoverButton} from './ndwu-popover.types';
import {NdwuPopoverDirective} from './ndwu-popover.directive';

class TestResizeObserver implements ResizeObserver {
  constructor(_callback: ResizeObserverCallback) {}

  public observe(_target: Element, _options?: ResizeObserverOptions): void {}

  public unobserve(_target: Element): void {}

  public disconnect(): void {}
}

function createMatchMedia(matches: boolean): (query: string) => MediaQueryList {
  return (query) => {
    return {
      matches,
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => true,
    } as MediaQueryList;
  };
}

@Component({
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NdwuPopoverDirective],
  template: `
    <button
      id="anchor"
      [ndwuPopover]="body()"
      [popoverTitle]="title()"
      [popoverShowClose]="showClose()"
      [popoverButtons]="buttons()"
    >
      Open
    </button>
  `,
})
class PopoverTestHostComponent {
  public readonly body = signal('Initial body');
  public readonly title = signal('Initial title');
  public readonly showClose = signal(true);
  public readonly buttons = signal<NdwuPopoverButton[]>([]);
}

function createFixture(): ComponentFixture<PopoverTestHostComponent> {
  const fixture = TestBed.createComponent(PopoverTestHostComponent);

  fixture.detectChanges();

  return fixture;
}

function popoverTrigger(fixture: ComponentFixture<PopoverTestHostComponent>): NdwuPopoverTriggerDirective {
  const popoverDebugElement = fixture.debugElement.query(By.directive(NdwuPopoverDirective));

  return popoverDebugElement.injector.get(NdwuPopoverTriggerDirective);
}

function popoverElement(): HTMLElement | null {
  return document.querySelector<HTMLElement>('.ndwu-popover');
}

function footerButton(popover: HTMLElement): HTMLButtonElement {
  const element = popover.querySelector<HTMLButtonElement>('.ndwu-popover__footer button');

  if (!element) {
    throw new Error('Popover footer button was not rendered.');
  }

  return element;
}

function openPopover(fixture: ComponentFixture<PopoverTestHostComponent>): void {
  popoverTrigger(fixture).toggle();
  fixture.detectChanges();
}

function updatesPopoverContentWhileOpen(): void {
  const fixture = createFixture();
  const trigger = popoverTrigger(fixture);
  const opened = vi.fn();
  const closed = vi.fn();

  trigger.opened.subscribe(opened);
  trigger.closed.subscribe(closed);
  openPopover(fixture);

  const initialPopover = popoverElement();

  expect(initialPopover).not.toBeNull();
  expect(initialPopover?.querySelector('.ndwu-popover__header-title')?.textContent?.trim()).toBe('Initial title');
  expect(initialPopover?.querySelector('.ndwu-popover__body')?.textContent?.trim()).toBe('Initial body');
  expect(initialPopover?.querySelector('.ndwu-popover__close')).not.toBeNull();

  fixture.componentInstance.title.set('Updated title');
  fixture.componentInstance.showClose.set(false);
  fixture.componentInstance.body.set('Updated body');
  fixture.componentInstance.buttons.set([{label: 'Updated action', primary: true}]);
  fixture.detectChanges();

  const updatedPopover = popoverElement();

  expect(updatedPopover).toBe(initialPopover);
  expect(updatedPopover?.querySelector('.ndwu-popover__header-title')?.textContent?.trim()).toBe('Updated title');
  expect(updatedPopover?.querySelector('.ndwu-popover__body')?.textContent?.trim()).toBe('Updated body');
  expect(updatedPopover?.querySelector('.ndwu-popover__close')).toBeNull();
  expect(updatedPopover ? footerButton(updatedPopover).textContent?.trim() : '').toBe('Updated action');
  expect(trigger.isOpen()).toBe(true);
  expect(opened).toHaveBeenCalledTimes(1);
  expect(closed).not.toHaveBeenCalled();
}

function disabledButtonStaysOpenAndCanBeEnabledWhileOpen(): void {
  const fixture = createFixture();
  const trigger = popoverTrigger(fixture);
  const onClick = vi.fn();

  fixture.componentInstance.buttons.set([{label: 'Continue', disabled: true, onClick}]);
  fixture.detectChanges();
  openPopover(fixture);

  const initialPopover = popoverElement();

  if (!initialPopover) {
    throw new Error('Popover was not rendered.');
  }

  const disabledButton = footerButton(initialPopover);

  expect(disabledButton.disabled).toBe(true);
  disabledButton.click();
  fixture.detectChanges();

  expect(onClick).not.toHaveBeenCalled();
  expect(popoverElement()).toBe(initialPopover);
  expect(trigger.isOpen()).toBe(true);

  fixture.componentInstance.buttons.set([{label: 'Continue', disabled: false, onClick}]);
  fixture.detectChanges();

  const enabledButton = footerButton(initialPopover);

  expect(enabledButton.disabled).toBe(false);
  expect(popoverElement()).toBe(initialPopover);

  enabledButton.click();
  fixture.detectChanges();

  expect(onClick).toHaveBeenCalledTimes(1);
  expect(popoverElement()).toBeNull();
  expect(trigger.isOpen()).toBe(false);
}

describe('NdwuPopoverDirective', () => {
  beforeEach(() => {
    vi.stubGlobal('ResizeObserver', TestResizeObserver);
    vi.stubGlobal('matchMedia', createMatchMedia(false));

    TestBed.configureTestingModule({
      imports: [PopoverTestHostComponent],
      providers: [provideZonelessChangeDetection()],
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('updates body, title, close button, and footer buttons while open', updatesPopoverContentWhileOpen);
  it(
    'keeps disabled footer buttons inert and enables them from a new array while open',
    disabledButtonStaysOpenAndCanBeEnabledWhileOpen,
  );
});
