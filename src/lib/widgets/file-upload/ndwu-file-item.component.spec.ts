import {Injectable, provideZonelessChangeDetection} from '@angular/core';
import {type ComponentFixture, TestBed} from '@angular/core/testing';
import {NdwuTranslationService} from '@ndw-ui-kit/core/l10n';
import {Subject} from 'rxjs';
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
      imports: [NdwuFileItemComponent],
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
});
