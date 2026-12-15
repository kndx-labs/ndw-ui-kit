import {type NdwuIconName} from '../../../icon-names';
import {type NdwuBadgeTone} from '../badge/ndwu-badge.component';

export type NdwuTabVariant = 'default' | 'bordered';
export type NdwuTabsScrollMode = 'auto' | 'scrollable';
export type NdwuTabWidthMode = 'content' | 'fixed';

export interface NdwuTabItem {
  id: string;
  label: string;
  /**
   * Id of the tab panel element, set as `aria-controls` on the tab.
   * The element must be in the DOM while the tab is selected;
   * panels of unselected tabs may be absent (e.g. rendered with `@if`).
   */
  panelId?: string;
  icon?: NdwuIconName | null;
  badge?: string | null;
  badgeTone?: NdwuBadgeTone;
  disabled?: boolean;
  widthMode?: NdwuTabWidthMode;
}
