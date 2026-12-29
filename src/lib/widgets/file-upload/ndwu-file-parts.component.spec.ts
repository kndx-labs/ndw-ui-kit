import {provideZonelessChangeDetection} from '@angular/core';
import {type ComponentFixture, TestBed} from '@angular/core/testing';
import {NdwuFileDropzoneComponent} from './ndwu-file-dropzone.component';
import {NdwuFileUploadHeaderComponent} from './ndwu-file-upload-header.component';
import type {NdwuFileInputValue} from './ndwu-file-upload.types';

describe('NdwuFileDropzoneComponent defaults', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [NdwuFileDropzoneComponent],
      providers: [provideZonelessChangeDetection()],
    });
  });

  it('shows default texts when used standalone', () => {
    const fixture: ComponentFixture<NdwuFileDropzoneComponent> = TestBed.createComponent(NdwuFileDropzoneComponent);

    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).querySelector('.ndwu-file-dropzone__hint')?.textContent?.trim())
      .toBe('Drag and drop a file here or');
  });
});

describe('NdwuFileUploadHeaderComponent defaults', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [NdwuFileUploadHeaderComponent],
      providers: [provideZonelessChangeDetection()],
    });
  });

  it('shows default texts when used standalone', () => {
    const fixture: ComponentFixture<NdwuFileUploadHeaderComponent> = TestBed.createComponent(
      NdwuFileUploadHeaderComponent,
    );
    const file: NdwuFileInputValue = {id: '1', name: 'a.txt', size: 1536, progress: 0, status: 'uploading'};

    fixture.componentRef.setInput('files', [file]);

    fixture.detectChanges();

    const hostElement = fixture.nativeElement as HTMLElement;

    expect(hostElement.querySelector('.ndwu-file-upload-header__title')?.textContent?.trim()).toBe('In progress');
    expect(hostElement.querySelector('[aria-label="Collapse upload list"]')).not.toBeNull();
  });
});
