import {computed, Directive, ElementRef, inject, input, output} from '@angular/core';
import {NDWU_TREE, type NdwuTreeParent} from './ndwu-tree.token';

@Directive({
  selector: '[ndwuTreeItem]',
  exportAs: 'ndwuTreeItem',
  host: {
    'role': 'treeitem',
    '[attr.aria-level]': 'level()',
    '[attr.aria-posinset]': 'posInSet()',
    '[attr.aria-setsize]': 'setSize()',
    '[attr.aria-expanded]': 'expandable() ? expanded() : null',
    '[attr.aria-selected]': 'selected() ? "true" : "false"',
    '[attr.aria-disabled]': 'disabledInput() ? "true" : null',
    '[attr.aria-busy]': 'loading() ? "true" : null',
    '[attr.tabindex]': 'tree.isTabStop(this) ? 0 : -1',
    '(focusin)': 'tree.setActiveItem(this)',
    '(click)': 'tree.selectItem(this)',
  },
})
export class NdwuTreeItemDirective<V = unknown> {
  public readonly elementRef = inject<ElementRef<HTMLElement>>(ElementRef);
  protected readonly tree: NdwuTreeParent = inject(NDWU_TREE);

  public readonly value = input.required<V>();
  public readonly level = input.required<number>();
  public readonly posInSet = input.required<number>();
  public readonly setSize = input.required<number>();
  public readonly label = input<string>('');
  public readonly expandable = input<boolean>(false);
  public readonly expanded = input<boolean>(false);
  public readonly loading = input<boolean>(false);
  // eslint-disable-next-line @angular-eslint/no-input-rename
  public readonly disabledInput = input<boolean>(false, {alias: 'disabled'});
  public readonly expandedChange = output<boolean>();
  public readonly selected = computed(() => this.tree.isSelected(this.value()));

  public toggle(): void {
    if (!this.expandable() || this.disabledInput() || this.loading()) {
      return;
    }

    this.expandedChange.emit(!this.expanded());
  }

  public focus(): void {
    this.elementRef.nativeElement.focus();
  }

  public getLabel(): string {
    return this.label() || this.elementRef.nativeElement.textContent?.trim() || '';
  }
}
