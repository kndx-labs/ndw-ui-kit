import {ChangeDetectionStrategy, Component, inject, input} from '@angular/core';
import {TranslateService} from '@ngx-translate/core';
import {NdwuTranslationService} from '@ndw-ui-kit/core/l10n';
import {NDWU_BYTES_FORMATTER} from '@ndw-ui-kit/core/utils';
import {NdwuFileUploadComponent, type NdwuFileInputValue, type NdwuTranslationTexts} from '@ndw-ui-kit/core/widgets';

const BYTE_UNIT_KEYS = ['b', 'kb', 'mb', 'gb'] as const;

@Component({
  selector: 'app-file-upload-bytes-formatter-demo',
  templateUrl: './file-upload-bytes-formatter-demo.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NdwuFileUploadComponent],
  providers: [
    {
      provide: NDWU_BYTES_FORMATTER,
      useFactory: () => {
        const translation = inject(NdwuTranslationService);
        const translate = inject(TranslateService, {optional: true});

        return (bytes: number): string => {
          const normalizedBytes = !bytes || bytes <= 0 ? 0 : bytes;
          const unitIndex = normalizedBytes === 0
            ? 0
            : Math.min(
              Math.floor(Math.log(normalizedBytes) / Math.log(1024)),
              BYTE_UNIT_KEYS.length - 1,
            );
          const value = normalizedBytes / 1024 ** unitIndex;
          const language = translate?.getCurrentLang() || 'en';
          const formattedValue = new Intl.NumberFormat(language, {maximumFractionDigits: 1}).format(value);
          const unit = translation.instant(
            `file-upload-showcase.bytes-formatter.units.${BYTE_UNIT_KEYS[unitIndex]}`,
          );

          return `${formattedValue} ${unit}`;
        };
      },
    },
  ],
})
export class FileUploadBytesFormatterDemoComponent {
  public readonly translationTexts = input.required<NdwuTranslationTexts>();

  protected readonly initialFiles: NdwuFileInputValue[] = [
    {
      id: 'bytes-formatter-800',
      name: 'small-file.txt',
      size: 800,
      progress: 100,
      status: 'success',
    },
    {
      id: 'bytes-formatter-1536',
      name: 'document.pdf',
      size: 1536,
      progress: 100,
      status: 'success',
    },
    {
      id: 'bytes-formatter-mb',
      name: 'image.png',
      size: 1024 * 1024 * 1.25,
      progress: 100,
      status: 'success',
    },
    {
      id: 'bytes-formatter-gb',
      name: 'archive.zip',
      size: 1024 ** 3 * 3.7,
      progress: 100,
      status: 'success',
    },
  ];
}
