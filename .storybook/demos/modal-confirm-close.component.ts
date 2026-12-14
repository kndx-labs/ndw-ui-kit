import {ChangeDetectionStrategy, Component, inject} from '@angular/core';
import {finalize, map} from 'rxjs';
import {
  NDWU_MODAL_REF,
  NdwuButtonComponent,
  NdwuConfirmModalConfig,
  NdwuModalActionsDirective,
  NdwuModalFooterDirective,
  NdwuModalRef,
  NdwuModalService,
} from '@ndw-ui-kit/core';

export const SB_CLOSE_CONFIRM_CONFIG: NdwuConfirmModalConfig = {
  header: 'Close this dialog?',
  confirmText: 'Close',
  cancelText: 'Stay',
};

@Component({
  selector: 'sb-modal-confirm-close',
  template: `
    <p>Closing this dialog asks for confirmation.</p>

    <div *ndwuModalFooter ndwuModalActions>
      <button ndwu-button variant="primary" label="Close" (click)="modalRef.closeIfAllowed()"></button>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NdwuButtonComponent, NdwuModalActionsDirective, NdwuModalFooterDirective],
})
export class SbModalConfirmCloseComponent {
  protected readonly modalRef = inject<NdwuModalRef>(NDWU_MODAL_REF);

  private readonly modal = inject(NdwuModalService);

  constructor() {
    this.modalRef.setCloseHandler(() => {
      const confirmRef = this.modal.confirm(SB_CLOSE_CONFIRM_CONFIG);

      return confirmRef.afterClosed$.pipe(
        map((result) => result === true),
        finalize(() => confirmRef.close()),
      );
    });
  }
}
