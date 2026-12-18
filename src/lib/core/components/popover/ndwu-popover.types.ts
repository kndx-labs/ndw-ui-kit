import type {Signal, TemplateRef} from '@angular/core';

export type {NdwuPopoverAlign, NdwuPopoverSide} from '@ndw-ui-kit/core/popover';

/** State of an open `ndwuPopover`; signals follow the directive's inputs while the popover is open. */
export interface NdwuPopoverState {
  readonly id: string;
  readonly body: Signal<TemplateRef<unknown> | string>;
  readonly title: Signal<string>;
  readonly showHeader: Signal<boolean>;
  readonly showClose: Signal<boolean>;
  readonly closeAriaLabel: Signal<string>;
  readonly buttons: Signal<NdwuPopoverButton[]>;
  close(): void;
}

export interface NdwuPopoverButton {
  label: string;
  primary?: boolean;
  /** Whether the button is disabled. */
  disabled?: boolean;
  onClick?: () => void;
}
