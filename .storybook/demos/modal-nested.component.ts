import {ChangeDetectionStrategy, Component, DestroyRef, Injector, inject} from '@angular/core';
import {
  NDWU_MODAL_DATA,
  NDWU_MODAL_REF,
  NdwuButtonComponent,
  NdwuModalActionsDirective,
  NdwuModalFooterDirective,
  NdwuModalRef,
  NdwuModalService,
} from '@ndw-ui-kit/core';

export interface SbModalNestedData {
  level: number;
}

@Component({
  selector: 'sb-modal-nested',
  template: `
    @if (data.level === 1) {
      <p>This is the parent dialog. Open a nested dialog from here.</p>
      <p>The parent is taller than the nested dialog, so the phone animations are easy to tell apart.</p>
    } @else {
      <p>This dialog was opened from the dialog below.</p>
    }

    <div *ndwuModalFooter ndwuModalActions>
      <button ndwu-button variant="secondary" label="Open nested dialog" (click)="openNested()"></button>
      <button ndwu-button variant="primary" label="Close" (click)="modalRef.closeIfAllowed()"></button>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NdwuButtonComponent, NdwuModalActionsDirective, NdwuModalFooterDirective],
})
export class SbModalNestedComponent {
  protected readonly modalRef = inject<NdwuModalRef>(NDWU_MODAL_REF);
  protected readonly data = inject<SbModalNestedData>(NDWU_MODAL_DATA);

  private readonly modal = inject(NdwuModalService);
  private readonly injector = inject(Injector);
  private childRef: NdwuModalRef | null = null;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.childRef?.close());
  }

  protected openNested(): void {
    const level = this.data.level + 1;

    this.childRef = this.modal.openDialog(SbModalNestedComponent, {
      title: `Nested dialog (level ${level})`,
      data: {level},
      stackingOnMobile: this.modalRef.config.stackingOnMobile ?? 'replace',
      injector: this.injector,
    });
  }
}
