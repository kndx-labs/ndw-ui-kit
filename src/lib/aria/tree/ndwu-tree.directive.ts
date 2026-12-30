import {
  afterRenderEffect,
  contentChildren,
  Directive,
  DestroyRef,
  inject,
  Injector,
  input,
  output,
  signal,
  type Signal,
} from '@angular/core';
import {FocusKeyManager} from '@angular/cdk/a11y';
import {NDWU_TREE, type NdwuTreeParent} from './ndwu-tree.token';
import {NdwuTreeItemDirective} from './ndwu-tree-item.directive';

const TREE_ACTION_KEYS = new Set(['ArrowLeft', 'ArrowRight', 'Enter', ' ']);

@Directive({
  selector: '[ndwuTree]',
  exportAs: 'ndwuTree',
  providers: [{provide: NDWU_TREE, useExisting: NdwuTreeDirective}],
  host: {
    'role': 'tree',
    '(keydown)': 'onKeydown($event)',
    '(focusout)': 'onFocusout()',
  },
})
export class NdwuTreeDirective<V = unknown> implements NdwuTreeParent {
  public readonly values = input<readonly V[]>([]);
  public readonly valuesChange = output<V[]>();
  public readonly items: Signal<readonly NdwuTreeItemDirective<V>[]> = contentChildren(NdwuTreeItemDirective<V>, {
    descendants: true,
  });

  private readonly activeItem = signal<NdwuTreeItemDirective<V> | null>(null);
  private readonly tabStopItem = signal<NdwuTreeItemDirective<V> | null>(null);
  private readonly keyManager: FocusKeyManager<NdwuTreeItemDirective<V>>;

  constructor() {
    const injector = inject(Injector);
    const destroyRef = inject(DestroyRef);

    this.keyManager = new FocusKeyManager(this.items, injector)
      .skipPredicate(() => false)
      .withWrap(false)
      .withHomeAndEnd()
      .withTypeAhead(200);
    destroyRef.onDestroy(() => this.keyManager.destroy());

    afterRenderEffect(() => {
      const items = this.items();
      const currentActiveItem = this.activeItem();
      let nextTabStop: NdwuTreeItemDirective<V> | null = null;

      if (currentActiveItem && items.includes(currentActiveItem)) {
        nextTabStop = currentActiveItem;
      } else {
        nextTabStop = items.find((item) => this.isSelected(item.value()))
          ?? items.find((item) => !item.disabledInput())
          ?? items[0]
          ?? null;
      }

      this.tabStopItem.set(nextTabStop);

      if (currentActiveItem && !items.includes(currentActiveItem)) {
        this.activeItem.set(nextTabStop);

        if (nextTabStop) {
          this.keyManager.updateActiveItem(nextTabStop);
        }
      }
    });
  }

  public isTabStop(item: unknown): boolean {
    return this.tabStopItem() === item;
  }

  public isSelected(value: unknown): boolean {
    return this.values().some((selected) => selected === value);
  }

  public setActiveItem(item: unknown): void {
    if (!this.isCurrentItem(item)) {
      return;
    }

    this.activeItem.set(item);
    this.tabStopItem.set(item);
    this.keyManager.updateActiveItem(item);
  }

  public selectItem(item: unknown): void {
    if (!this.isCurrentItem(item)) {
      return;
    }

    const value = item.value();

    if (item.disabledInput() || this.isSelected(value)) {
      return;
    }

    this.valuesChange.emit([value]);
  }

  protected onKeydown(event: KeyboardEvent): void {
    const activeItem = this.activeItem();

    if (event.target !== activeItem?.elementRef.nativeElement) {
      return;
    }

    if (event.altKey || event.ctrlKey || event.metaKey) {
      return;
    }

    if (event.shiftKey || !TREE_ACTION_KEYS.has(event.key)) {
      this.keyManager.onKeydown(event);

      return;
    }

    event.preventDefault();
    this.keyManager.cancelTypeahead();

    switch (event.key) {
      case 'ArrowRight':
        this.handleArrowRight(activeItem);

        return;
      case 'ArrowLeft':
        this.handleArrowLeft(activeItem);

        return;
      case 'Enter':
      case ' ':
        this.selectItem(activeItem);

        return;
      default:
        return;
    }
  }

  protected onFocusout(): void {
    this.keyManager.cancelTypeahead();
  }

  private handleArrowRight(item: NdwuTreeItemDirective<V>): void {
    if (!item.expandable()) {
      return;
    }

    if (!item.expanded()) {
      if (!item.disabledInput() && !item.loading()) {
        item.toggle();
      }

      return;
    }

    const items = this.items();
    const itemIndex = items.indexOf(item);
    const nextItem = items[itemIndex + 1];

    if (nextItem && nextItem.level() > item.level()) {
      this.keyManager.setActiveItem(nextItem);
    }
  }

  private handleArrowLeft(item: NdwuTreeItemDirective<V>): void {
    if (item.expandable() && item.expanded() && !item.disabledInput() && !item.loading()) {
      item.toggle();

      return;
    }

    const items = this.items();
    const itemIndex = items.indexOf(item);

    for (let index = itemIndex - 1; index >= 0; index--) {
      const parent = items[index];

      if (parent && parent.level() < item.level()) {
        this.keyManager.setActiveItem(parent);

        return;
      }
    }
  }

  private isCurrentItem(item: unknown): item is NdwuTreeItemDirective<V> {
    return this.items().includes(item as NdwuTreeItemDirective<V>);
  }
}
