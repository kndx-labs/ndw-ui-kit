import {ChangeDetectionStrategy, Component, Injectable, inject} from '@angular/core';
import {
  NDWU_MODAL_REF,
  NdwuButtonComponent,
  NdwuModalActionsDirective,
  NdwuModalFooterDirective,
  NdwuModalRef,
} from '@ndw-ui-kit/core';

@Injectable()
export class SbModalScopedService {
  public readonly label = 'Story component provider';
}

@Component({
  selector: 'sb-modal-injector',
  template: `
    @if (scopedService) {
      <p>Resolved provider: <b>{{ scopedService.label }}</b></p>
    } @else {
      <p>The provider is not available: the dialog uses the root injector.</p>
    }

    <div *ndwuModalFooter ndwuModalActions>
      <button ndwu-button variant="primary" label="Close" (click)="modalRef.close()"></button>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NdwuButtonComponent, NdwuModalActionsDirective, NdwuModalFooterDirective],
})
export class SbModalInjectorComponent {
  protected readonly modalRef = inject<NdwuModalRef>(NDWU_MODAL_REF);
  protected readonly scopedService = inject(SbModalScopedService, {optional: true});
}
