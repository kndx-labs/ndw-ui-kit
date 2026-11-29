import {provideHttpClient} from '@angular/common/http';
import {EnvironmentProviders, Injectable, Provider} from '@angular/core';
import {TranslateLoader, TranslationObject, provideTranslateLoader, provideTranslateService} from '@ngx-translate/core';
import {provideNdwuAllIcons} from '@ndw-ui-kit/core';
import {provideNdwuNgxTranslate} from '@ndw-ui-kit/core/l10n/ngx-translate';
import {Observable, of} from 'rxjs';
import kitDe from '../src/storybook/localization/de/kit.json';
import kitEn from '../src/storybook/localization/kit.json';

export const SB_LOCALES = ['en', 'de'] as const;

export type SbLocale = typeof SB_LOCALES[number];

export const SB_DEFAULT_LOCALE: SbLocale = 'en';

const DICTIONARIES: Record<SbLocale, TranslationObject> = {en: kitEn, de: kitDe};

export const isSbLocale = (value: unknown): value is SbLocale => {
  return SB_LOCALES.some((locale) => locale === value);
};

@Injectable()
class SbTranslateLoader extends TranslateLoader {
  public getTranslation(lang: string): Observable<TranslationObject> {
    return of(isSbLocale(lang) ? DICTIONARIES[lang] : {});
  }
}

export const STORYBOOK_PROVIDERS: (Provider | EnvironmentProviders)[] = [
  provideHttpClient(),
  provideNdwuAllIcons(),
];

export const localizationProviders = (locale: SbLocale): Provider[] => {
  return [
    ...provideTranslateService({
      loader: provideTranslateLoader(SbTranslateLoader),
      fallbackLang: SB_DEFAULT_LOCALE,
      lang: locale,
    }),
    ...provideNdwuNgxTranslate(),
  ];
};
