import {NgTemplateOutlet} from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  Injector,
  afterNextRender,
  computed,
  contentChild,
  inject,
  input,
  output,
  viewChildren,
} from '@angular/core';
import {NdwuTreeDirective, NdwuTreeItemDirective} from '@ndw-ui-kit/core/aria';
import {NdwuIconComponent} from '../icon/ndwu-icon.component';
import {NdwuSpokesLoaderComponent} from '../spokes-loader/ndwu-spokes-loader.component';
import {buildTreeRows, type TreeRow} from './ndwu-tree-rows';
import {NdwuTreeNodeDirective} from './ndwu-tree-node.directive';
import type {NdwuTreeAdapter, NdwuTreeExpandOn, NdwuTreeKey} from './ndwu-tree.types';

const ROW_START_PADDING = 12;
const ROW_DEPTH_PADDING = 28;

@Component({
  selector: 'ndwu-tree',
  templateUrl: './ndwu-tree.component.html',
  styleUrl: './ndwu-tree.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgTemplateOutlet, NdwuIconComponent, NdwuSpokesLoaderComponent, NdwuTreeDirective, NdwuTreeItemDirective],
  host: {
    '(click)': 'onTreeClick($event)',
    '(dblclick)': 'onTreeDblclick($event)',
  },
})
export class NdwuTreeComponent<T = unknown, K extends NdwuTreeKey = NdwuTreeKey> {
  public readonly nodes = input.required<readonly T[]>();
  public readonly nodeAdapter = input.required<NdwuTreeAdapter<T, K>>();
  public readonly expanded = input<ReadonlySet<K>>(new Set());
  public readonly expandedChange = output<ReadonlySet<K>>();
  public readonly selected = input<K | null>(null);
  public readonly selectedChange = output<K>();
  public readonly loading = input<ReadonlySet<K>>(new Set());
  public readonly highlighted = input<ReadonlySet<K>>(new Set());
  public readonly expandOn = input<NdwuTreeExpandOn>('dblclick');
  public readonly ariaLabel = input<string>('');
  public readonly ariaLabelledby = input<string | null>(null);
  public readonly nodeExpanded = output<T>();

  protected readonly nodeTemplate = contentChild(NdwuTreeNodeDirective<T>);
  protected readonly treeItems = viewChildren(NdwuTreeItemDirective<K>);
  protected readonly rows = computed(() => buildTreeRows(this.nodes(), this.nodeAdapter(), this.expanded()));
  protected readonly selectedValues = computed<readonly K[]>(() => {
    const selected = this.selected();

    return selected === null ? [] : [selected];
  });

  private readonly injector = inject(Injector);

  public scrollToNode(key: K, options?: ScrollIntoViewOptions): void {
    afterNextRender(() => {
      const item = this.treeItems().find((candidate) => candidate.value() === key);

      item?.elementRef.nativeElement.scrollIntoView(options ?? {block: 'nearest'});
    }, {injector: this.injector});
  }

  protected onValuesChange(values: K[]): void {
    const [selected] = values;

    if (selected !== undefined) {
      this.selectedChange.emit(selected);
    }
  }

  protected onTreeClick(event: MouseEvent): void {
    const row = this.rowFromEvent(event);

    if (!row) {
      return;
    }

    if (row.disabled || this.expandOn() !== 'click') {
      return;
    }

    this.setExpanded(row, !row.expanded);
  }

  protected onTreeDblclick(event: MouseEvent): void {
    const row = this.rowFromEvent(event);

    if (!row) {
      return;
    }

    if (row.disabled || this.expandOn() !== 'dblclick') {
      return;
    }

    this.setExpanded(row, !row.expanded);
  }

  protected onToggleClick(event: MouseEvent, item: NdwuTreeItemDirective<K>): void {
    event.stopPropagation();
    item.toggle();
  }

  protected stopPropagation(event: MouseEvent): void {
    event.stopPropagation();
  }

  protected onItemExpandedChange(row: TreeRow<T, K>, expanded: boolean): void {
    this.setExpanded(row, expanded);
  }

  protected isSelected(key: K): boolean {
    return this.selected() === key;
  }

  protected isLoading(key: K): boolean {
    return this.loading().has(key);
  }

  protected isHighlighted(key: K): boolean {
    return this.highlighted().has(key);
  }

  protected rowPadding(level: number): number {
    return ROW_START_PADDING + (level - 1) * ROW_DEPTH_PADDING;
  }

  private setExpanded(row: TreeRow<T, K>, expanded: boolean): void {
    if (!row.expandable || row.disabled || this.loading().has(row.key) || row.expanded === expanded) {
      return;
    }

    const next = new Set(this.expanded());

    if (expanded) {
      next.add(row.key);
    } else {
      next.delete(row.key);
    }

    this.expandedChange.emit(next);

    if (expanded) {
      this.nodeExpanded.emit(row.node);
    }
  }

  private rowFromEvent(event: MouseEvent): TreeRow<T, K> | null {
    if (!(event.target instanceof Element)) {
      return null;
    }

    const rowElement = event.target.closest('.ndwu-tree__row');

    if (!rowElement) {
      return null;
    }

    const item = this.treeItems().find((candidate) => candidate.elementRef.nativeElement === rowElement);

    if (!item) {
      return null;
    }

    return this.rows().find((row) => row.key === item.value()) ?? null;
  }
}
