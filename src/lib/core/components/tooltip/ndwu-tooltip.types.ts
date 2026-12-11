import type {Signal, TemplateRef} from '@angular/core';
import type {NdwuLocalizableHtml} from '@ndw-ui-kit/core/l10n';

/** Tooltip content: plain string (rendered as HTML) or a template rendered with `tooltipContext`. */
export type NdwuTooltipContent = NdwuLocalizableHtml | TemplateRef<NdwuTooltipTemplateContext>;

/** Context of a template passed as tooltip content; the consumer's value is `$implicit`. */
export interface NdwuTooltipTemplateContext<C = unknown> {
  $implicit: C;
}

/** State of an open `ndwuTooltip`; signals follow the directive's inputs while the tooltip is open. */
export interface NdwuTooltipState {
  readonly id: string;
  readonly content: Signal<NdwuTooltipContent>;
  readonly context: Signal<unknown>;
  /** When false, the tooltip is not a live region (its text is announced via `aria-describedby`). */
  readonly isLive: Signal<boolean>;
  readonly maxWidth: Signal<string | null>;
}

export type {NdwuPopoverAlign, NdwuTooltipPosition} from '@ndw-ui-kit/core/popover';
