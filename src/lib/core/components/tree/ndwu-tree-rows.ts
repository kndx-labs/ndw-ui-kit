import type {NdwuIconName} from '../../../icon-names';
import type {NdwuOptionFieldSelector} from '../../../shared.types';
import type {NdwuTreeAdapter, NdwuTreeKey} from './ndwu-tree.types';

export interface TreeRow<T, K extends NdwuTreeKey> {
  node: T;
  key: K;
  label: string;
  icon: NdwuIconName | null;
  meta: string | null;
  level: number;
  posInSet: number;
  setSize: number;
  expandable: boolean;
  expanded: boolean;
  disabled: boolean;
}

function resolve<T, R>(node: T, selector: NdwuOptionFieldSelector<T, R>): R {
  if (typeof selector === 'function') {
    return selector(node);
  }

  return node[selector] as unknown as R;
}

export function buildTreeRows<T, K extends NdwuTreeKey>(
  nodes: readonly T[],
  adapter: NdwuTreeAdapter<T, K>,
  expandedKeys: ReadonlySet<K>,
): TreeRow<T, K>[] {
  const rows: TreeRow<T, K>[] = [];

  function addSiblings(siblings: readonly T[], level: number): void {
    siblings.forEach((node, index) => {
      const key = resolve(node, adapter.key);
      const children = resolve(node, adapter.children) ?? [];
      const expandable = adapter.hasChildren
        ? Boolean(resolve(node, adapter.hasChildren))
        : children.length > 0;
      const expanded = expandable && expandedKeys.has(key);
      const icon = adapter.icon ? resolve(node, adapter.icon) : null;
      const meta = adapter.meta ? resolve(node, adapter.meta) : null;

      rows.push({
        node,
        key,
        label: resolve(node, adapter.label),
        icon: icon ?? null,
        meta: meta ?? null,
        level,
        posInSet: index + 1,
        setSize: siblings.length,
        expandable,
        expanded,
        disabled: adapter.disabled ? Boolean(resolve(node, adapter.disabled)) : false,
      });

      if (expanded && children.length > 0) {
        addSiblings(children, level + 1);
      }
    });
  }

  addSiblings(nodes, 1);

  return rows;
}
