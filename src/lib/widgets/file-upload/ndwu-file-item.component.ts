import {ChangeDetectionStrategy, Component, booleanAttribute, computed, inject, input, output} from '@angular/core';
import {toSignal} from '@angular/core/rxjs-interop';
import {NdwuLocalizePipe, NdwuTranslationService} from '@ndw-ui-kit/core/l10n';
import {NDWU_BYTES_FORMATTER, shortenFileName} from '@ndw-ui-kit/core/utils';
import {
  NDWU_ICON_NAME,
  NDWU_PROGRESS_BAR_COLOR,
  NDWU_SIZE,
  NDWU_SIZE_TOKEN,
  NdwuButtonComponent,
  NdwuIconComponent,
  type NdwuIconName,
  NdwuProgressBarComponent,
  NdwuResizeObserverDirective,
  NdwuSizeDirective,
} from '@ndw-ui-kit/core';
import type {NdwuFileInputValue, NdwuTranslationTexts} from './ndwu-file-upload.types';
import {NDWU_FILE_UPLOAD_DEFAULT_TEXTS} from './ndwu-file-upload.defaults';

const COMPACT_WIDTH_THRESHOLD = 360;

@Component({
  selector: 'ndwu-file-item',
  templateUrl: './ndwu-file-item.component.html',
  styleUrl: './ndwu-file-item.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    NdwuLocalizePipe,
    NdwuButtonComponent,
    NdwuIconComponent,
    NdwuProgressBarComponent,
  ],
  hostDirectives: [
    {
      directive: NdwuSizeDirective,
      inputs: ['ndwuSize: size'],
    },
    NdwuResizeObserverDirective,
  ],
  providers: [
    {
      provide: NDWU_SIZE_TOKEN,
      useFactory: () => {
        const component = inject(NdwuFileItemComponent);

        return () => component.effectiveSize();
      },
    },
  ],
})
export class NdwuFileItemComponent {
  protected readonly sizeSvc = inject(NdwuSizeDirective);
  private readonly resizeSvc = inject(NdwuResizeObserverDirective);
  private readonly parentSize = inject(NDWU_SIZE_TOKEN, {optional: true, skipSelf: true});
  private readonly translation = inject(NdwuTranslationService);
  private readonly formatFileSize = inject(NDWU_BYTES_FORMATTER);
  private readonly langChange = toSignal(this.translation.onLangChange$, {equal: () => false});
  protected readonly ICON_NAME = NDWU_ICON_NAME;

  public readonly effectiveSize = computed(() => {
    const explicitSize = this.sizeSvc.size() ?? this.parentSize?.();

    if (explicitSize) {
      return explicitSize;
    }

    const width = this.resizeSvc.width();

    return this.resizeSvc.measured() && width > 0 && width < COMPACT_WIDTH_THRESHOLD
      ? NDWU_SIZE.L
      : NDWU_SIZE.XL;
  });

  public readonly file = input.required<NdwuFileInputValue>();
  public readonly disabled = input(false, {transform: booleanAttribute});
  public readonly statusTexts = input<NdwuTranslationTexts['status']>();
  public readonly actionTexts = input<NdwuTranslationTexts['action']>();

  public readonly removed = output<string>();
  public readonly retryRequested = output<string>();
  public readonly cancelRequested = output<string>();

  /** @deprecated Use `removed` instead. Will be removed in 0.9.0. */
  public readonly remove = output<string>();
  /** @deprecated Use `retryRequested` instead. Will be removed in 0.9.0. */
  public readonly retry = output<string>();
  /** @deprecated Use `cancelRequested` instead. Will be removed in 0.9.0. */
  public readonly fileCancel = output<string>();

  protected readonly effectiveStatusTexts = computed(() => ({
    ...NDWU_FILE_UPLOAD_DEFAULT_TEXTS.status,
    ...this.statusTexts(),
  }));

  protected readonly effectiveActionTexts = computed(() => ({
    ...NDWU_FILE_UPLOAD_DEFAULT_TEXTS.action,
    ...this.actionTexts(),
  }));

  protected readonly rootClass = computed(() => {
    const classes = [
      'ndwu-file-item',
      `ndwu-file-item--${this.effectiveSize() === NDWU_SIZE.XL ? 'XL' : 'L'}`,
      `ndwu-file-item--${this.file().status}`,
    ];

    if (this.disabled()) {
      classes.push('ndwu-file-item--disabled');
    }

    return classes.join(' ');
  });

  protected readonly hasProgressBar = computed(() => {
    const status = this.file().status;

    return status === 'uploading' || status === 'success' || status === 'error';
  });

  protected readonly progressColor = computed(() => {
    const status = this.file().status;

    switch (status) {
      case 'success':
        return NDWU_PROGRESS_BAR_COLOR.SUCCESS;
      case 'error':
        return NDWU_PROGRESS_BAR_COLOR.DANGER;
      default:
        return NDWU_PROGRESS_BAR_COLOR.PRIMARY;
    }
  });

  protected readonly statusIcon = computed<NdwuIconName>(() => {
    const status = this.file().status;

    switch (status) {
      case 'uploading':
        return NDWU_ICON_NAME.LOADING_L;
      case 'success':
        return NDWU_ICON_NAME.SUCCESS_L;
      case 'error':
        return NDWU_ICON_NAME.ERROR_L;
      case 'warning':
        return NDWU_ICON_NAME.WARNING_L;
      case 'canceled':
        return NDWU_ICON_NAME.CLOSE_L;
      default:
        return NDWU_ICON_NAME.FILE_L;
    }
  });

  protected readonly statusText = computed(() => {
    const status = this.file().status;
    const texts = this.effectiveStatusTexts();

    return (texts as Record<string, string>)[status] ?? '';
  });

  protected readonly formattedSize = computed(() => {
    this.langChange();

    return this.formatFileSize(this.file().size);
  });

  protected readonly displayFileName = computed(() => {
    const value = this.effectiveSize() === NDWU_SIZE.XL ? 40 : 30;

    return shortenFileName(this.file().name, value);
  });

  protected onRemove(event: Event): void {
    event.stopPropagation();
    this.removed.emit(this.file().id);
    this.remove.emit(this.file().id);
  }

  protected onRetry(event: Event): void {
    event.stopPropagation();
    this.retryRequested.emit(this.file().id);
    this.retry.emit(this.file().id);
  }

  protected onCancel(event: Event): void {
    event.stopPropagation();
    this.cancelRequested.emit(this.file().id);
    this.fileCancel.emit(this.file().id);
  }
}
