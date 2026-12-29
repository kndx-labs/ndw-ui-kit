import {ChangeDetectionStrategy, Component, provideZonelessChangeDetection, signal} from '@angular/core';
import {type ComponentFixture, TestBed} from '@angular/core/testing';
import {By} from '@angular/platform-browser';
import {NdwuFileDropzoneComponent} from './ndwu-file-dropzone.component';
import {NdwuFileUploadComponent} from './ndwu-file-upload.component';
import type {NdwuTranslationTexts} from './ndwu-file-upload.types';

@Component({
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NdwuFileUploadComponent],
  template: `
    <ndwu-file-upload
      [maxSizeMB]="1"
      [translationTexts]="texts()"
    />
  `,
})
class FileUploadTestHostComponent {
  public readonly texts = signal<NdwuTranslationTexts | undefined>(undefined);
}

class TestResizeObserver implements ResizeObserver {
  constructor(_callback: ResizeObserverCallback) {}

  public observe(_target: Element, _options?: ResizeObserverOptions): void {}

  public unobserve(_target: Element): void {}

  public disconnect(): void {}
}

const createFixture = (): ComponentFixture<FileUploadTestHostComponent> => {
  const fixture = TestBed.createComponent(FileUploadTestHostComponent);

  fixture.detectChanges();

  return fixture;
};

const selectFiles = (fixture: ComponentFixture<FileUploadTestHostComponent>, files: File[]): void => {
  const dropzone = fixture.debugElement.query(By.directive(NdwuFileDropzoneComponent));

  dropzone.triggerEventHandler('filesSelected', files);
  fixture.detectChanges();
};

describe('NdwuFileUploadComponent defaults', () => {
  beforeEach(() => {
    vi.stubGlobal('ResizeObserver', TestResizeObserver);

    TestBed.configureTestingModule({
      imports: [FileUploadTestHostComponent],
      providers: [provideZonelessChangeDetection()],
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('shows default tooLarge error for oversized files', () => {
    const fixture = createFixture();
    const file = new File(['large'], 'large.txt');

    Object.defineProperty(file, 'size', {value: 2 * 1024 * 1024});

    selectFiles(fixture, [file]);

    expect((fixture.nativeElement as HTMLElement).querySelector('.ndwu-file-item__error-text')?.textContent?.trim())
      .toBe('File exceeds size limit');
  });

  it('lets translationTexts.validation.tooLarge override the error', () => {
    const fixture = createFixture();
    const file = new File(['large'], 'large.txt');

    Object.defineProperty(file, 'size', {value: 2 * 1024 * 1024});
    fixture.componentInstance.texts.set({validation: {tooLarge: 'too.large'}});
    fixture.detectChanges();

    selectFiles(fixture, [file]);

    expect((fixture.nativeElement as HTMLElement).querySelector('.ndwu-file-item__error-text')?.textContent?.trim())
      .toBe('too.large');
  });

  it('hides status when its translation text is empty', () => {
    const fixture = createFixture();
    const file = new File(['small'], 'small.txt');

    Object.defineProperty(file, 'size', {value: 1024});
    fixture.componentInstance.texts.set({status: {queued: ''}});
    fixture.detectChanges();

    selectFiles(fixture, [file]);

    expect((fixture.nativeElement as HTMLElement).querySelector('.ndwu-file-item__status')).toBeNull();
  });
});
