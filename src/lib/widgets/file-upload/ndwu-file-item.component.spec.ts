import {ChangeDetectionStrategy, Component, Injectable, provideZonelessChangeDetection, viewChild} from '@angular/core';
import {type ComponentFixture, TestBed} from '@angular/core/testing';
import {NdwuTranslationService} from '@ndw-ui-kit/core/l10n';
import {NDWU_BYTES_FORMATTER} from '@ndw-ui-kit/core/utils';
import {Subject} from 'rxjs';
import {NdwuFileUploadComponent} from './ndwu-file-upload.component';
import {NdwuFileItemComponent} from './ndwu-file-item.component';
import type {NdwuFileInputValue} from './ndwu-file-upload.types';

class TestResizeObserver implements ResizeObserver {
  constructor(_callback: ResizeObserverCallback) {}

  public observe(_target: Element, _options?: ResizeObserverOptions): void {}

  public unobserve(_target: Element): void {}

  public disconnect(): void {}
}

const FILE: NdwuFileInputValue = {id: '1', name: 'a.txt', size: 1536, progress: 0, status: 'queued'};

@Injectable()
class FileItemTestTranslationService extends NdwuTranslationService {
  public readonly refresh = new Subject<void>();
  public readonly onLangChange$ = this.refresh.asObservable();

  public instant(key: string): string {
    return key;
  }
}

@Component({
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NdwuFileUploadComponent],
  providers: [{provide: NDWU_BYTES_FORMATTER, useValue: () => 'subtree'}],
  template: '<ndwu-file-upload />',
})
class FileUploadSizeProviderHostComponent {
  public readonly upload = viewChild.required(NdwuFileUploadComponent);
}

const createFixture = (): ComponentFixture<NdwuFileItemComponent> => {
  const fixture = TestBed.createComponent(NdwuFileItemComponent);

  fixture.componentRef.setInput('file', FILE);
  fixture.detectChanges();

  return fixture;
};

describe('NdwuFileItemComponent defaults', () => {
  beforeEach(() => {
    vi.stubGlobal('ResizeObserver', TestResizeObserver);

    TestBed.configureTestingModule({
      imports: [FileUploadSizeProviderHostComponent, NdwuFileItemComponent],
      providers: [
        provideZonelessChangeDetection(),
        FileItemTestTranslationService,
        {provide: NdwuTranslationService, useExisting: FileItemTestTranslationService},
      ],
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('shows default status text when used standalone', () => {
    const fixture = createFixture();

    expect((fixture.nativeElement as HTMLElement).querySelector('.ndwu-file-item__status')?.textContent?.trim())
      .toBe('Queued');
  });

  it('shows default remove label when used standalone', () => {
    const fixture = createFixture();

    expect((fixture.nativeElement as HTMLElement).querySelector('[aria-label="Remove"]')).not.toBeNull();
  });

  it('keeps current output with the default formatter', () => {
    const fixture = createFixture();

    expect((fixture.nativeElement as HTMLElement).querySelector('.ndwu-file-item__size')?.textContent?.trim())
      .toBe('1.5 KB');
  });

  it('uses a root formatter provider', () => {
    TestBed.overrideProvider(NDWU_BYTES_FORMATTER, {useValue: (bytes: number) => `size:${bytes}`});

    const fixture = createFixture();

    expect((fixture.nativeElement as HTMLElement).querySelector('.ndwu-file-item__size')?.textContent?.trim())
      .toBe('size:1536');
  });

  it('passes raw bytes to the formatter', () => {
    const received: number[] = [];

    TestBed.overrideProvider(NDWU_BYTES_FORMATTER, {
      useValue: (bytes: number) => {
        received.push(bytes);

        return 'custom';
      },
    });

    const fixture = TestBed.createComponent(NdwuFileItemComponent);

    fixture.componentRef.setInput('file', {...FILE, size: 0});
    fixture.detectChanges();

    fixture.componentRef.setInput('file', {...FILE, size: Number.NaN});
    fixture.detectChanges();

    expect(received).toEqual([0, Number.NaN]);
  });

  it('uses a subtree provider for items inside ndwu-file-upload', () => {
    TestBed.configureTestingModule({
      providers: [{provide: NDWU_BYTES_FORMATTER, useValue: () => 'root'}],
    });

    const fixture = TestBed.createComponent(FileUploadSizeProviderHostComponent);

    fixture.detectChanges();
    fixture.componentInstance.upload().setFiles([FILE]);
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).querySelector('.ndwu-file-item__size')?.textContent?.trim())
      .toBe('subtree');
  });

  it('re-renders on every language refresh', () => {
    let lang = 'en';

    TestBed.overrideProvider(NDWU_BYTES_FORMATTER, {
      useValue: (bytes: number) => `${lang}:${bytes}`,
    });

    const fixture = createFixture();

    const translation = TestBed.inject(NdwuTranslationService) as FileItemTestTranslationService;
    const size = (): string | undefined => {
      return (fixture.nativeElement as HTMLElement).querySelector('.ndwu-file-item__size')?.textContent?.trim();
    };

    expect(size()).toBe('en:1536');

    lang = 'ru';
    translation.refresh.next();
    fixture.detectChanges();
    expect(size()).toBe('ru:1536');

    lang = 'de';
    translation.refresh.next();
    fixture.detectChanges();
    expect(size()).toBe('de:1536');
  });
});
