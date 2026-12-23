import type {NdwuIconName} from '../../../icon-names';
import type {NdwuOptionFieldSelector} from '../../../shared.types';

export type NdwuTreeKey = string | number;

export interface NdwuTreeAdapter<T, K extends NdwuTreeKey = NdwuTreeKey> {
  key: NdwuOptionFieldSelector<T, K>;
  label: NdwuOptionFieldSelector<T, string>;
  children: NdwuOptionFieldSelector<T, readonly T[] | null | undefined>;
  hasChildren?: NdwuOptionFieldSelector<T, boolean | undefined>;
  disabled?: NdwuOptionFieldSelector<T, boolean | undefined>;
  icon?: NdwuOptionFieldSelector<T, NdwuIconName | null | undefined>;
  meta?: NdwuOptionFieldSelector<T, string | null | undefined>;
}

export const NDWU_TREE_EXPAND_ON = {
  TOGGLE: 'toggle',
  CLICK: 'click',
  DBLCLICK: 'dblclick',
} as const;

export type NdwuTreeExpandOn = (typeof NDWU_TREE_EXPAND_ON)[keyof typeof NDWU_TREE_EXPAND_ON];
