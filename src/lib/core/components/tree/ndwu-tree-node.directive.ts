import {Directive, TemplateRef, inject, input} from '@angular/core';

export interface NdwuTreeNodeContext<T> {
  $implicit: T;
  level: number;
  expanded: boolean;
  selected: boolean;
  disabled: boolean;
}

@Directive({
  selector: 'ng-template[ndwuTreeNode]',
})
export class NdwuTreeNodeDirective<T = unknown> {
  /** Required. Used to infer the node type for this template. */
  public readonly ndwuTreeNode = input.required<readonly T[]>();
  public readonly templateRef = inject<TemplateRef<NdwuTreeNodeContext<T>>>(TemplateRef);

  public static ngTemplateContextGuard<T>(
    _directive: NdwuTreeNodeDirective<T>,
    _context: unknown,
  ): _context is NdwuTreeNodeContext<T> {
    return true;
  }
}
