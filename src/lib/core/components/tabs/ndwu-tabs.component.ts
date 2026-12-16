import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  inject,
  input,
  output,
  signal,
  viewChildren,
} from '@angular/core';
import {type NdwuTabItem, type NdwuTabVariant, type NdwuTabWidthMode, type NdwuTabsScrollMode} from './ndwu-tabs.types';
import {NdwuTabItemComponent} from './ndwu-tab-item.component';
import {NDWU_SIZE, type NdwuSize} from '../../../shared.types';

const NAVIGATION_KEYS = new Set(['ArrowLeft', 'ArrowRight', 'Home', 'End']);

@Component({
  selector: 'ndwu-tabs',
  templateUrl: './ndwu-tabs.component.html',
  styleUrl: './ndwu-tabs.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NdwuTabItemComponent],
  host: {
    '[class]': 'hostClass()',
    '[attr.role]': '"tablist"',
    '[style]': 'scrollStyle()',
    '(keydown)': 'onKeydown($event)',
    '(focusin)': 'onFocusin($event)',
    '(focusout)': 'onFocusout($event)',
  },
})
export class NdwuTabsComponent {
  public readonly tabs = input.required<NdwuTabItem[]>();
  public readonly selectedTabId = input<string | null>(null);
  public readonly size = input<NdwuSize>(NDWU_SIZE.L);
  public readonly variant = input<NdwuTabVariant>('default');
  public readonly scrollMode = input<NdwuTabsScrollMode>('auto');
  public readonly scrollContainerWidth = input<string>('auto');
  public readonly tabWidthMode = input<NdwuTabWidthMode>('content');

  public readonly selectedTabIdChange = output<string>();

  /** @deprecated Use `selectedTabIdChange` instead. Will be removed in 0.9.0. */
  public readonly tabChange = output<string>();

  private readonly hostElement = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly focusedTabId = signal<string | null>(null);

  protected readonly hostClass = computed(() => {
    return [
      'ndwu-tabs',
      `ndwu-tabs--size-${this.size()}`,
      `ndwu-tabs--variant-${this.variant()}`,
      `ndwu-tabs--scroll-${this.scrollMode()}`,
    ].join(' ');
  });

  protected readonly scrollStyle = computed(() => {
    return {'--ndwu-tabs-scroll-width': this.scrollContainerWidth()};
  });

  protected readonly tabStopId = computed(() => {
    const tabs = this.tabs();
    const focusedTab = tabs.find((tab) => tab.id === this.focusedTabId());

    if (focusedTab && !focusedTab.disabled) {
      return focusedTab.id;
    }

    const selectedTab = tabs.find((tab) => tab.id === this.selectedTabId());

    if (selectedTab && !selectedTab.disabled) {
      return selectedTab.id;
    }

    const firstEnabledTab = tabs.find((tab) => !tab.disabled);

    return firstEnabledTab?.id ?? null;
  });

  private readonly tabButtons = viewChildren<NdwuTabItemComponent, ElementRef<HTMLButtonElement>>(
    NdwuTabItemComponent,
    {read: ElementRef},
  );

  protected onFocusin(event: FocusEvent): void {
    const index = this.tabButtons().findIndex((tabButton) => tabButton.nativeElement === event.target);

    if (index === -1) {
      return;
    }

    this.focusedTabId.set(this.tabs()[index]?.id ?? null);
  }

  protected onFocusout(event: FocusEvent): void {
    const target = event.relatedTarget;

    if (target instanceof Node && this.hostElement.nativeElement.contains(target)) {
      return;
    }

    this.focusedTabId.set(null);
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) {
      return;
    }

    if (!NAVIGATION_KEYS.has(event.key)) {
      return;
    }

    const tabs = this.tabs();
    const enabled = this.tabButtons().filter((_, index) => !tabs[index]?.disabled);
    const currentIndex = enabled.findIndex((tabButton) => tabButton.nativeElement === event.target);

    if (currentIndex === -1) {
      return;
    }

    event.preventDefault();

    enabled[this.getTargetIndex(event.key, currentIndex, enabled.length)]?.nativeElement.focus();
  }

  protected onTabSelect(tab: NdwuTabItem): void {
    if (tab.disabled) {
      return;
    }

    this.selectedTabIdChange.emit(tab.id);
    this.tabChange.emit(tab.id);
  }

  protected isTabSelected(tab: NdwuTabItem): boolean {
    return this.selectedTabId() === tab.id;
  }

  private getTargetIndex(key: string, currentIndex: number, count: number): number {
    switch (key) {
      case 'ArrowRight':
        return (currentIndex + 1) % count;
      case 'ArrowLeft':
        return (currentIndex - 1 + count) % count;
      case 'Home':
        return 0;
      default:
        return count - 1;
    }
  }
}
