# 008 Locale toolbar through ngx-translate

- Status: Accepted
- Date: 2026-11-20

## Context and Problem Statement

Kit components translate texts through `NdwuTranslationService`
([`translation.service.ts`](../../../src/lib/l10n/services/translation.service.ts)).
Without app provider it falls back to `NdwuNoopTranslationService`,
whose `instant` returns key
([`noop-translation.service.ts`](../../../src/lib/l10n/services/noop-translation.service.ts)).
Kit ships ngx-translate adapter, `provideNdwuNgxTranslate()`
([`ndw-ui-kit-ngx-translate.providers.ts`](../../../src/lib/l10n/ngx-translate/ndw-ui-kit-ngx-translate.providers.ts)),
which binds `NdwuTranslationService` to `NdwuNgxTranslationService`,
`TranslateService` wrapper. Kit ships no translations of own keys; each
app adds them, e.g. `ndwu.validation.*` keys.

Storybook had no translation providers, so kit texts such as default
validation errors were never translated: `NdwuValidators.required()`
without `errorLabel` showed `ndwu.validation.required`. Playground, kit
demo app in `src/playground/`, already covers both setups: `yarn start`
with `@ngx-translate/core` and `yarn playground:no-l10n` with no-op provider
([CONTRIBUTING.md → Run the playground](../../../CONTRIBUTING.md#run-the-playground)).
Its merged dictionaries hold every playground key, kit
`ndwu.validation.*` keys included.

Story's own key: separate problem. Such key is missing from every
playground dictionary, so Locale toolbar never translates it: every
Locale item shows raw key. This matters for `localizeHtml` pipe
([`localize-html.pipe.ts`](../../../src/lib/l10n/localize-html.pipe.ts)),
which trusts only translated text:

- key that service translates gives trusted HTML;
- key that service doesn't translate comes back as plain string.
  `[innerHTML]` sanitizes that string, so inline `style` is removed.

So story showing trusted translated HTML needs key that service translates.

Storybook adds constraint: when toolbar change adds or removes wrapper
component around story, template changes, and Storybook's Angular
renderer then remounts story, i.e. destroys it and renders it again.

Problem: show kit texts translated, as app with localization shows them,
and as raw keys, as app without localization shows them, with one
toolbar; and let single story resolve its own keys.

## Considered Options

Decision answers two questions: how toolbar translates kit texts, and
how single story resolves its own keys.

The toolbar:

1. **No translation in Storybook, raw keys only.** Rejected: kit texts
   such as default validation errors were never translated. Raw keys
   stay available as toolbar's `no localization` item (option 3).
2. **A Storybook-owned dictionary.** Postponed: merged playground files
   already give stories every playground key, kit keys included, without
   extra wiring. Before playground removal, playground texts must move to
   Storybook-owned folder, and `providers.ts` must import them from there.
3. **Locale toolbar (`English`, `Deutsch`, `no localization`) with
   ngx-translate providers added per story through `applicationConfig`
   and dictionaries from the merged playground `en` / `de` files.**
   Accepted: stories run kit's own ngx-translate adapter, as app with
   localization does, and `no localization` runs kit's no-op default,
   as app without localization does.

A story's own keys:

4. **Story-level `withTranslations(map)`,** which replaces
   `NdwuTranslationService` for one story. Accepted: story's key
   resolves under every Locale item, `no localization` included, and
   other stories keep toolbar's translations.

## Decision Outcome

Options 3 and 4 were chosen. Locale toolbar translates kit texts
through kit's ngx-translate adapter, and `withTranslations` gives
single story its own keys.

### Locale toolbar

[`with-locale.decorator.ts`](../../decorators/with-locale.decorator.ts)
defines `locale` global: toolbar `Locale` with icon `globe` and
`dynamicTitle`. Items: one per `SB_LOCALES` entry
([`providers.ts`](../../providers.ts), see
[Localization providers](#localization-providers)), titled from
`LOCALE_NAMES` as `Locale: English` and `Locale: Deutsch`, plus
`Locale: no localization` (value `none`). Initial value:
`SB_DEFAULT_LOCALE`, `en`. [`preview.ts`](../../preview.ts) registers
`withLocale` for every story, right after root `applicationConfig`.

`withLocale` handles two cases:

- `no localization`: returns story unchanged, no providers, no wrapper,
  so kit's no-op service returns keys;
- any other value: `withLocale` takes locale from `SB_LOCALES`, or `en`
  for unknown value (`locale:fr` in URL gives English), adds
  `applicationConfig({providers: localizationProviders(locale)})`,
  imports `SbLocaleProviderComponent` and wraps story in
  `sb-locale-provider`, whose `sbToolbarLocale` input gets that locale.

[`locale-provider.component.ts`](../../decorators/locale-provider.component.ts)
is `sb-locale-provider` (`SbLocaleProviderComponent`),
`display: contents` component whose `effect` calls
`TranslateService.use()` with input whenever it changes.

What Locale switch does:

- between `English` and `Deutsch`, on story's own page: decorator
  returns same template, only `sbToolbarLocale` prop changes. Storybook
  pushes new prop and doesn't remount story, so new `lang`
  in `localizationProviders(locale)` has no effect. Already running story
  switches language through `use()`;
- on docs page: Storybook's Angular docs renderer remounts story on every
  update of args or globals, so every Locale switch remounts it;
- to or from `no localization`: wrapper appears or goes, so template
  changes and Storybook remounts story with or without providers.
  Without wrapper, renderer would keep old providers: it compares
  templates, not `applicationConfig` providers.

"Show code" shows story template only, without
`sb-locale-provider`: [`preview.ts`](../../preview.ts) sets
`docs.source.excludeDecorators: true`, so "Show code" leaves out
every decorator, `withLocale` included.

### Localization providers

[`providers.ts`](../../providers.ts) exports `SB_LOCALES` (`en`, `de`),
`SB_DEFAULT_LOCALE` (`en`), `isSbLocale` and function
`localizationProviders(locale)`, which returns:

- `provideTranslateService` with `SbTranslateLoader`,
  `fallbackLang: 'en'` and `lang: locale`;
- `provideNdwuNgxTranslate()`.

`SbTranslateLoader` returns dictionary for `en` or `de`, `{}` for any
other language. Dictionaries: static imports of
`src/playground/assets/i18n/en.json` and `de.json`. Localization
providers are not in `STORYBOOK_PROVIDERS`, which holds only
`provideHttpClient()` and `provideNdwuAllIcons()`.

### Dictionaries

`src/playground/assets/i18n/*.json` are git-ignored
([`.gitignore`](../../../.gitignore)) and written by `merge-playground-i18n`
([`merge-playground-i18n.ts`](../../../scripts/merge-playground-i18n.ts)):
`en` holds merged source strings, each other language is `en`
deep-merged with its translations, so every locale file is complete.
`storybook` and `build-storybook` scripts run `merge-playground-i18n`
first, as `start` and `build-playground` do
([`package.json`](../../../package.json)). After editing playground
texts, restart `yarn storybook` to pick them up.

### Story-level translations

[`story-translations.ts`](../../helpers/story-translations.ts) exports
`withTranslations(map)`: story-level `applicationConfig` that provides
`NdwuTranslationService` with `instant` returning map value or key, and
`onLangChange$` set to `NEVER`. It takes precedence over Locale toolbar,
under `Deutsch` and under `no localization` alike. Story-level, so other
stories keep Locale toolbar's translations. Within its story it replaces
whole service: every key, kit keys included, goes through map.

Used by: `Core/Notification` `StyledHtmlMessage`
([`ndwu-notification.stories.ts`](../../../src/lib/core/components/notification/ndwu-notification.stories.ts))
and `Widgets/Empty State` `StyledHtml`
([`ndwu-empty-state.stories.ts`](../../../src/lib/widgets/empty-state/ndwu-empty-state.stories.ts)).
Both resolve one key to HTML with inline `style`.

### Texts in stories and pages

Apart from `withTranslations` stories, stories write own texts, such as
field labels, as plain English, not as keys, so only kit texts follow
toolbar, as in `DefaultErrorLabels` story of
[`ndwu-input-field.stories.ts`](../../../src/lib/form-field/components/input-field/ndwu-input-field.stories.ts).
Validators in stories get English `errorLabel`
([README → Form stories](../../README.md#form-stories)), except in
stories that show kit's default error keys. Registry pages use plain
English texts, not translation keys, so they read same under every Locale
item ([README → Registry pages](../../README.md#registry-pages)).

## Consequences

### Pros:

- Kit texts show in English and German as app with ngx-translate shows
  them, through kit's own adapter.
- `no localization` shows what app without localization sees:
  raw keys from no-op service.
- On story's own page, Locale switch between English and Deutsch updates
  running story without remount.
- Every playground key, kit keys included, works in
  stories without extra wiring.
- Story can resolve its own keys, e.g. to show trusted translated HTML,
  without touching other stories.
- Registry pages read same under every Locale item.

### Cons:

- Locale switch to or from `no localization` remounts story. That remount,
  and no remount between `English` and `Deutsch`, rely on renderer comparing
  templates, not `applicationConfig` providers: re-check both after
  Storybook upgrade, such as move to
  `@storybook/angular-vite` ([README → Build](../../README.md#build)).
- Storybook depends on playground files: dictionaries exist only after
  `merge-playground-i18n` has run, playground text edit needs Storybook
  restart, and before playground is removed
  ([CONTRIBUTING.md](../../../CONTRIBUTING.md#storybook)) its texts must
  move to Storybook-owned folder.
- No rule says where new component's kit keys and German texts go: it
  gets stories, not showcase with `localization/` folder
  ([CONTRIBUTING.md → Showcases](../../../CONTRIBUTING.md#showcases)).
  `ndwu.validation.*` keys sit in
  `src/playground/localization/shared.json` and `de/shared.json`.
- Only `en` and `de`: another language needs dictionary and
  entries in `SB_LOCALES` and `LOCALE_NAMES`.
- Story texts that are not kit keys stay English under `Deutsch`.
- `withTranslations` story has one map and its `onLangChange$` never
  emits: every key in it, kit keys included, shows map text or raw key
  under every Locale item.
