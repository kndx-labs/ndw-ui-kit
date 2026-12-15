# 008 Locale toolbar through ngx-translate

- Status: Accepted
- Date: 2026-11-20
- Relevant PR(s): https://github.com/kndx-labs/ndw-ui-kit/pull/79 https://github.com/kndx-labs/ndw-ui-kit/pull/95

## Context and Problem Statement

Kit components translate their texts through `NdwuTranslationService`
([`translation.service.ts`](../../../src/lib/l10n/services/translation.service.ts)).
Without a provider from the app it falls back to
`NdwuNoopTranslationService`, whose `instant` returns the key
([`noop-translation.service.ts`](../../../src/lib/l10n/services/noop-translation.service.ts)).
The kit ships an ngx-translate adapter, `provideNdwuNgxTranslate()`
([`ndw-ui-kit-ngx-translate.providers.ts`](../../../src/lib/l10n/ngx-translate/ndw-ui-kit-ngx-translate.providers.ts)),
which binds `NdwuTranslationService` to `NdwuNgxTranslationService`, a
wrapper of `TranslateService`. The kit ships no translations of its own
keys; each app adds them, e.g. the `ndwu.validation.*` keys.

Storybook had no translation providers, so kit texts such as the
default validation errors were never translated:
`NdwuValidators.required()` without an `errorLabel` showed
`ndwu.validation.required`. The playground, the kit's demo app in
`src/playground/`, already covers both setups: `yarn start` with
`@ngx-translate/core` and `yarn playground:no-l10n` with the no-op provider
([CONTRIBUTING.md → Run the playground](../../../CONTRIBUTING.md#run-the-playground)).
Its merged dictionaries hold every playground key, kit keys such as
`ndwu.validation.*` and `table.paginator.*` included.

A story's own key is a separate problem. Such a key is missing
from every playground dictionary, so the Locale toolbar never translates
it: every Locale item shows the raw key. This matters
for the `localizeHtml` pipe
([`localize-html.pipe.ts`](../../../src/lib/l10n/localize-html.pipe.ts)),
which trusts only translated text:

- a key the service translates gives trusted HTML;
- a key the service doesn't translate comes back as a plain string.
  `[innerHTML]` sanitizes that string, so an inline `style` is removed.

So a story that shows trusted translated HTML needs a key that the
service translates.

Storybook adds a constraint: a toolbar change that adds or removes a
wrapper component around the story changes the template, and
Storybook's Angular renderer then remounts the story, that is, destroys
the story and renders it again.

Problem: show kit texts translated, as an app with localization shows
them, and as raw keys, as an app without localization shows them, with
one toolbar; and let a single story resolve its own keys.

## Considered Options

The decision answers two questions: how the toolbar translates kit
texts, and how a single story resolves its own keys.

The toolbar:

1. **No translation in Storybook, raw keys only.** Rejected: kit texts
   such as the default validation errors were never translated. Raw keys
   stay available as the toolbar's `no localization` item (option 3).
2. **A Storybook-owned dictionary.** Postponed: the merged playground
   files already give stories every playground key, kit keys included,
   without extra wiring. Before the playground is removed, the playground
   texts have to move to a Storybook-owned folder, and `providers.ts` has
   to import them from that folder.
3. **Locale toolbar (`English`, `Deutsch`, `no localization`) with
   ngx-translate providers added per story through `applicationConfig`
   and dictionaries from the merged playground `en` / `de` files.**
   Accepted: stories run the kit's own ngx-translate adapter, as an app
   with localization does, and `no localization` runs the kit's no-op
   default, as an app without localization does.

A story's own keys:

4. **Story-level `withTranslations(map)`,** which replaces
   `NdwuTranslationService` for one story. Accepted: the story's key
   resolves under every Locale item, `no localization` included, and
   other stories keep the toolbar's translations.

## Decision Outcome

Options 3 and 4 were chosen. A Locale toolbar translates kit texts
through the kit's ngx-translate adapter, and `withTranslations` gives a
single story its own keys.

### Locale toolbar

[`with-locale.decorator.ts`](../../decorators/with-locale.decorator.ts)
defines the `locale` global: toolbar `Locale`, icon `globe`, items
`Locale: English` and `Locale: Deutsch`, one per `SB_LOCALES` entry
([`providers.ts`](../../providers.ts), see
[Localization providers](#localization-providers)) with its title from
`LOCALE_NAMES`, plus `Locale: no localization` (value `none`), with
`dynamicTitle`; its initial value is `SB_DEFAULT_LOCALE`, `en`.
[`preview.ts`](../../preview.ts) registers `withLocale` for every story,
right after the root `applicationConfig`.

`withLocale` handles two cases:

- `no localization`: returns the story unchanged, with no providers and
  no wrapper, so the kit's no-op service returns the keys;
- any other value: a locale from `SB_LOCALES`, else `en` (`locale:fr`
  in the URL falls back to English). It adds
  `applicationConfig({providers: localizationProviders(locale)})`,
  imports `SbLocaleProviderComponent` and wraps the story in
  `sb-locale-provider` with its `sbToolbarLocale` input set to the
  locale.

[`locale-provider.component.ts`](../../decorators/locale-provider.component.ts)
is `sb-locale-provider` (`SbLocaleProviderComponent`), a
`display: contents` component whose `effect` calls
`TranslateService.use()` with the input whenever it changes.

What a Locale switch does:

- between `English` and `Deutsch`, on the story's own page: the
  decorator returns the same template, and only the `sbToolbarLocale`
  prop changes. Storybook pushes the new prop and does not remount the
  story, so the new `lang` in `localizationProviders(locale)` has no
  effect. The running story switches language through `use()`;
- on the docs page: Storybook's Angular docs renderer remounts the story
  on every update of args or globals, so every Locale switch remounts it;
- to or from `no localization`: the wrapper appears or goes, so the
  template changes and Storybook remounts the story with or without the
  providers. Without the wrapper the renderer would keep the old
  providers: it compares templates, not `applicationConfig` providers.

"Show code" shows the story template only, without `sb-locale-provider`:
[`preview.ts`](../../preview.ts) sets
`docs.source.excludeDecorators: true`, so "Show code" leaves out
every decorator, `withLocale` included.

### Localization providers

[`providers.ts`](../../providers.ts) exports `SB_LOCALES` (`en`, `de`),
`SB_DEFAULT_LOCALE` (`en`), `isSbLocale` and the function
`localizationProviders(locale)`, which returns:

- `provideTranslateService` with `SbTranslateLoader`, `fallbackLang: 'en'`
  and `lang: locale`;
- `provideNdwuNgxTranslate()`.

`SbTranslateLoader` returns the dictionary for `en` or `de` and `{}` for
any other language. The dictionaries are static imports of
`src/playground/assets/i18n/en.json` and `de.json`. The localization
providers are not in `STORYBOOK_PROVIDERS`, which holds only
`provideHttpClient()` and `provideNdwuAllIcons()`.

### Dictionaries

`src/playground/assets/i18n/*.json` are git-ignored
([`.gitignore`](../../../.gitignore)) and written by
`merge-playground-i18n`
([`merge-playground-i18n.ts`](../../../scripts/merge-playground-i18n.ts)):
`en` holds the merged source strings, and each other language is `en`
deep-merged with its translations, so every locale file is complete.
The `storybook` and `build-storybook` scripts run `merge-playground-i18n`
first, as `start` and `build-playground` do
([`package.json`](../../../package.json)). After editing playground texts,
restart `yarn storybook` to pick them up.

### Story-level translations

[`story-translations.ts`](../../helpers/story-translations.ts) exports
`withTranslations(map)`: a story-level `applicationConfig` that provides
`NdwuTranslationService` with `instant` returning the map value or the
key, and `onLangChange$` set to `NEVER`. It takes precedence over the
Locale toolbar, under `Deutsch` and under `no localization` alike. It
is story-level, so other stories keep the Locale
toolbar's translations. Within its story it replaces the whole service:
every key, kit keys included, goes through the map.

Used by: `Core/Notification` `StyledHtmlMessage`
([`ndwu-notification.stories.ts`](../../../src/lib/core/components/notification/ndwu-notification.stories.ts))
and `Widgets/Empty State` `StyledHtml`
([`ndwu-empty-state.stories.ts`](../../../src/lib/widgets/empty-state/ndwu-empty-state.stories.ts)).
Both resolve one key to HTML with an inline `style`.

### Texts in stories and pages

Apart from `withTranslations` stories, stories write their own texts,
such as field labels, as plain English, not as keys, so only kit texts
follow the toolbar (`DefaultErrorLabels`,
[`ndwu-input-field.stories.ts`](../../../src/lib/form-field/components/input-field/ndwu-input-field.stories.ts)).
Validators in stories get an English `errorLabel`
([README → Form stories](../../README.md#form-stories)), except in
stories that show the kit's default error keys. The registry pages use
plain English texts, not translation keys, so they read the same under
every Locale item ([README → Registry pages](../../README.md#registry-pages)).

## Consequences

### Pros:

- Kit texts show in English and German as an app with ngx-translate
  shows them, through the kit's own adapter.
- `no localization` shows what an app without localization sees: raw
  keys from the no-op service.
- On a story's own page a switch between English and Deutsch updates the
  running story without a remount.
- Every playground key, kit keys included, works in stories without
  extra wiring.
- A story can resolve its own keys, e.g. to show trusted translated
  HTML, without touching other stories.
- The registry pages read the same under every Locale item.

### Cons:

- A switch to or from `no localization` remounts the story. Dropping the
  providers there and keeping the story mounted between `English` and
  `Deutsch` both rely on the renderer comparing templates, not
  `applicationConfig` providers: re-check them after a Storybook upgrade,
  such as the move to `@storybook/angular-vite`
  ([README → Build](../../README.md#build)).
- Storybook depends on playground files: the dictionaries exist only after
  `merge-playground-i18n` has run, a playground text edit needs a Storybook
  restart, and before the playground is removed
  ([CONTRIBUTING.md](../../../CONTRIBUTING.md#storybook)) its texts have
  to move to a Storybook-owned folder.
- No rule says where a new component's kit keys and German texts go: it
  gets stories, not a showcase with a `localization/` folder
  ([CONTRIBUTING.md → Showcases](../../../CONTRIBUTING.md#showcases)).
  The `ndwu.validation.*` keys sit in
  `src/playground/localization/shared.json` and `de/shared.json`.
- Only `en` and `de`: another language needs a dictionary and
  entries in `SB_LOCALES` and `LOCALE_NAMES`.
- Story texts that are not kit keys stay English under `Deutsch`.
- A `withTranslations` story has one map and its `onLangChange$` never
  emits: every key in it, kit keys included, shows the map text or the
  raw key under every Locale item.
