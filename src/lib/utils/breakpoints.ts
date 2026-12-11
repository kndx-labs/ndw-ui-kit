import {BreakpointObserver, Breakpoints} from '@angular/cdk/layout';
import {type Signal, inject} from '@angular/core';
import {toSignal} from '@angular/core/rxjs-interop';
import {map} from 'rxjs';

/**
 * Media query string for the "handset" (mobile) breakpoint.
 *
 * Re-exports `Breakpoints.Handset` from `@angular/cdk/layout`.
 * The scripts counterpart (`HANDSET_BREAKPOINT` in `scripts/conf.ts`) hard-codes
 * the same value to avoid pulling Angular platform code into a plain Node.js context.
 */
export const HANDSET_BREAKPOINT = Breakpoints.Handset;

/** Returns a signal that tracks whether the current viewport matches handset size. */
export function injectIsHandset(): Signal<boolean> {
  const breakpoint = inject(BreakpointObserver);

  return toSignal(
    breakpoint.observe(HANDSET_BREAKPOINT).pipe(map((result) => result.matches)),
    {initialValue: breakpoint.isMatched(HANDSET_BREAKPOINT)},
  );
}
