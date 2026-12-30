import {ChangeDetectionStrategy, Component, DestroyRef, inject, viewChild} from '@angular/core';
import {type NdwuFileInputValue, NdwuFileUploadComponent} from '@ndw-ui-kit/core/widgets';

const TICK_MS = 300;
const STEP_PERCENT = 15;
const DONE_PERCENT = 100;

@Component({
  selector: 'sb-file-upload-progress',
  templateUrl: './file-upload-progress.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NdwuFileUploadComponent],
})
export class SbFileUploadProgressComponent {
  private readonly upload = viewChild.required(NdwuFileUploadComponent);
  private readonly timers = new Map<string, ReturnType<typeof setInterval>>();

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      this.timers.forEach((timer) => clearInterval(timer));
      this.timers.clear();
    });
  }

  protected startUploads(files: NdwuFileInputValue[]): void {
    files.forEach((file) => this.startUpload(file.id));
  }

  protected stopUploads(files: NdwuFileInputValue[]): void {
    files.forEach((file) => this.stopUpload(file.id));
  }

  private startUpload(fileId: string): void {
    let progress = 0;

    this.stopUpload(fileId);
    this.upload().updateFileProgress(fileId, {status: 'uploading', progress});

    const timer = setInterval(
      () => {
        progress = Math.min(DONE_PERCENT, progress + STEP_PERCENT);

        if (progress === DONE_PERCENT) {
          this.stopUpload(fileId);
          this.upload().updateFileProgress(fileId, {status: 'success', progress});

          return;
        }

        this.upload().updateFileProgress(fileId, {status: 'uploading', progress});
      },
      TICK_MS,
    );

    this.timers.set(fileId, timer);
  }

  private stopUpload(fileId: string): void {
    const timer = this.timers.get(fileId);

    if (timer !== undefined) {
      clearInterval(timer);
      this.timers.delete(fileId);
    }
  }
}
