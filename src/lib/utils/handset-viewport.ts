import {type Signal, inject} from '@angular/core';
import {BreakpointObserver} from '@angular/cdk/layout';
import {toSignal} from '@angular/core/rxjs-interop';
import {map} from 'rxjs';
import {HANDSET_BREAKPOINT} from './breakpoints';

/** Returns a signal that tracks whether the current viewport matches handset size. */
export function injectHandsetViewport(): Signal<boolean> {
  const breakpoint = inject(BreakpointObserver);

  return toSignal(
    breakpoint.observe(HANDSET_BREAKPOINT).pipe(map((result) => result.matches)),
    {initialValue: breakpoint.isMatched(HANDSET_BREAKPOINT)},
  );
}
