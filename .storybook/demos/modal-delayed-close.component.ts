import {ChangeDetectionStrategy, Component, inject, signal} from '@angular/core';
import {map, of, timer} from 'rxjs';
import {
  NDWU_MODAL_REF,
  NdwuButtonComponent,
  NdwuModalActionsDirective,
  NdwuModalFooterDirective,
  NdwuModalRef,
  NdwuProgressBarComponent,
} from '@ndw-ui-kit/core';

export const SB_CLOSE_DELAY_MS = 2000;

@Component({
  selector: 'sb-modal-delayed-close',
  template: `
    @if (isDelayed()) {
      <p>Close is delayed by 2 s.</p>
    } @else {
      <p>Close works at once.</p>
    }

    <div role="status">
      @if (isClosing()) {
        <p>Closing…</p>
        <ndwu-progress-bar mode="indeterminate" label="Closing" />
      }
    </div>

    <div *ndwuModalFooter ndwuModalActions>
      <button
        ndwu-button
        variant="secondary"
        [label]="isDelayed() ? 'Remove close delay' : 'Delay close by 2 s'"
        (click)="toggleDelay()"
      ></button>
      <button ndwu-button variant="primary" label="Close" (click)="modalRef.closeIfAllowed()"></button>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NdwuButtonComponent, NdwuModalActionsDirective, NdwuModalFooterDirective, NdwuProgressBarComponent],
})
export class SbModalDelayedCloseComponent {
  protected readonly modalRef = inject<NdwuModalRef>(NDWU_MODAL_REF);
  protected readonly isDelayed = signal(false);
  protected readonly isClosing = signal(false);

  constructor() {
    this.modalRef.setCloseHandler(() => {
      if (!this.isDelayed()) {
        return of(true);
      }

      this.isClosing.set(true);

      return timer(SB_CLOSE_DELAY_MS).pipe(map(() => true));
    });
  }

  protected toggleDelay(): void {
    if (this.isClosing()) {
      return;
    }

    this.isDelayed.update((isDelayed) => !isDelayed);
  }
}
