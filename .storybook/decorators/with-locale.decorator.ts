import {Decorator, Preview, applicationConfig, componentWrapperDecorator, moduleMetadata} from '@storybook/angular';
import {SB_DEFAULT_LOCALE, SB_LOCALES, SbLocale, isSbLocale, localizationProviders} from '../providers';
import {SbLocaleProviderComponent} from './locale-provider.component';

const NO_LOCALIZATION = 'none';

const LOCALE_NAMES: Record<SbLocale, string> = {en: 'English', de: 'Deutsch'};

export const localeGlobalType: Preview['globalTypes'] = {
  locale: {
    description: 'Language of kit texts; no localization runs the story without translation providers',
    toolbar: {
      title: 'Locale',
      icon: 'globe',
      items: [
        ...SB_LOCALES.map((locale) => ({value: locale, title: `Locale: ${LOCALE_NAMES[locale]}`})),
        {value: NO_LOCALIZATION, title: 'Locale: no localization'},
      ],
      dynamicTitle: true,
    },
  },
};

export const localeInitialGlobal: Preview['initialGlobals'] = {
  locale: SB_DEFAULT_LOCALE,
};

const withLocaleProviderImport = moduleMetadata({
  imports: [SbLocaleProviderComponent],
});

export const withLocale: Decorator = (storyFn, context) => {
  const value: unknown = context.globals['locale'];

  if (value === NO_LOCALIZATION) {
    return storyFn();
  }

  const locale = isSbLocale(value) ? value : SB_DEFAULT_LOCALE;
  const withProviders = applicationConfig({providers: localizationProviders(locale)});
  const withWrapper = componentWrapperDecorator(SbLocaleProviderComponent, {sbToolbarLocale: locale});

  return withWrapper(() => withLocaleProviderImport(() => withProviders(storyFn, context), context), context);
};
