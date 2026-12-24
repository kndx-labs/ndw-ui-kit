import {InjectionToken} from '@angular/core';

export interface NdwuTreeParent {
  isTabStop(item: unknown): boolean;
  isSelected(value: unknown): boolean;
  /** Called on focusin: makes the item active without moving focus. */
  setActiveItem(item: unknown): void;
  /** Selects the item unless it is disabled. */
  selectItem(item: unknown): void;
}

export const NDWU_TREE = new InjectionToken<NdwuTreeParent>('NDWU_TREE');
