import {ChangeDetectionStrategy, Component, inject, input} from '@angular/core';
import {TranslateService} from '@ngx-translate/core';
import {NdwuTranslationService} from '@ndw-ui-kit/core/l10n';
import {NDWU_BYTES_FORMATTER, type NdwuBytesFormatter} from '@ndw-ui-kit/core/utils';
import {type NdwuFileInputValue, NdwuFileUploadComponent, type NdwuTranslationTexts} from '@ndw-ui-kit/core/widgets';
import {type ByteUnitKey, formatBytesForLocale} from './file-upload-bytes-formatter-demo.utils';

const UNIT_KEY_PREFIX = 'file-upload-showcase.bytes-formatter.units';

// Reads the language and the unit translations on every call: nothing is captured,
// so the sizes follow language switches (NDWU_BYTES_FORMATTER contract).
function createDemoBytesFormatter(): NdwuBytesFormatter {
  const translation = inject(NdwuTranslationService);
  const translate = inject(TranslateService, {optional: true});
  const unitLabel = (unit: ByteUnitKey): string => translation.instant(`${UNIT_KEY_PREFIX}.${unit}`);

  return (bytes) => {
    const lang = translate?.getCurrentLang() || 'en';

    return formatBytesForLocale(bytes, lang, unitLabel);
  };
}

@Component({
  selector: 'app-file-upload-bytes-formatter-demo',
  templateUrl: './file-upload-bytes-formatter-demo.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NdwuFileUploadComponent],
  providers: [{provide: NDWU_BYTES_FORMATTER, useFactory: createDemoBytesFormatter}],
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
