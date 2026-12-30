import {Injectable, inject} from '@angular/core';
import {TranslateParser, TranslateService} from '@ngx-translate/core';
import {Observable} from 'rxjs';
import {NdwuTranslationService} from '@ndw-ui-kit/core/l10n';

@Injectable()
export class NdwuNgxTranslationService extends NdwuTranslationService {
  private readonly translate = inject(TranslateService);
  private readonly parser = inject(TranslateParser);

  public get onLangChange$(): Observable<unknown> {
    return this.translate.onTranslationRefresh;
  }

  public instant(key: string, params?: Record<string, unknown>): string {
    const result = String(this.translate.instant(key, params));

    if (params && result === key) {
      return String(this.parser.interpolate(key, params) ?? key);
    }

    return result;
  }
}
