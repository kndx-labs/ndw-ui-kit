import {Directive, TemplateRef, inject} from '@angular/core';
import type {NdwuOption} from '../../../shared.types';

/** Context passed to a custom display template for the multi-select trigger. */
export interface NdwuMultiSelectDisplayContext<T = NdwuOption> {
  empty: boolean;
  selectedValues: readonly (string | number)[];
  normalizedOptions: readonly NdwuOption[];
  selectedOptions: readonly T[];
  allOptions: readonly T[];
}

/**
 * Use on an `ng-template` to customize the trigger for `ndwu-multi-select` or
 * `ndwu-multi-select-field`. Context includes original selected options and
 * normalized options ready for display.
 *
 * Example context variables:
 * - `let-selectedOptions="selectedOptions"`
 * - `let-normalizedOptions="normalizedOptions"`
 * - `let-selectedValues="selectedValues"`
 * - `let-empty="empty"`
 */
@Directive({
  selector: '[ndwuMultiSelectDisplay]',
})
export class NdwuMultiSelectDisplayDirective {
  public readonly templateRef = inject<TemplateRef<NdwuMultiSelectDisplayContext>>(TemplateRef);
}
