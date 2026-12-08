import {Injector, effect, inject, untracked} from '@angular/core';

export interface ExpansionCallbacks {
  onOpen: () => void;
  onClose: () => void;
}

/** Runs callbacks when an expanded signal changes between open and closed. */
export function trackExpansionTransitions(
  isExpanded: () => boolean,
  callbacks: ExpansionCallbacks,
  injector: Injector = inject(Injector),
): void {
  let wasExpanded = false;

  effect(
    () => {
      const expanded = isExpanded();

      if (!wasExpanded && expanded) {
        untracked(() => callbacks.onOpen());
      }

      if (wasExpanded && !expanded) {
        untracked(() => callbacks.onClose());
      }

      wasExpanded = expanded;
    },
    {injector},
  );
}
