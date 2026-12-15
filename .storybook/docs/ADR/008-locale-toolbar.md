# 008 Locale toolbar through ngx-translate

- Status: Accepted
- Date: 2026-11-20

## Context and Problem Statement

Kit components translate texts through `NdwuTranslationService`; without
app provider, kit's no-op default returns keys. Kit ships ngx-translate
adapter but no translations of own keys: each app adds them. Merged
playground dictionaries hold every playground key, kit keys included.

Storybook had no translation providers, so kit texts such as default
validation errors showed raw keys. Storybook must show kit texts both
translated and as raw keys, as apps with and without localization do,
with one toolbar, and let single story resolve its own keys. Story's own
key is in no playground dictionary, so toolbar never translates it, and
`localizeHtml` pipe trusts only translated text: story showing trusted
HTML needs its key translated.

## Considered Options

Decision answers two questions: how toolbar translates kit texts, and
how single story resolves its own keys.

The toolbar:

1. **No translation in Storybook, raw keys only.** Rejected: kit texts
   never translated.
2. **A Storybook-owned dictionary.** Postponed: merged playground files
   already give every playground key without extra wiring. Before
   playground removal, its texts must move to Storybook-owned folder.
3. **Locale toolbar (`English`, `Deutsch`, `no localization`) with
   ngx-translate providers added per story through `applicationConfig`
   and dictionaries from the merged playground `en` / `de` files.**
   Accepted: stories run kit's own adapter, and `no localization` runs
   its no-op default, as apps with and without localization do.

A story's own keys:

4. **Story-level `withTranslations(map)`,** which replaces
   `NdwuTranslationService` for one story. Accepted: story's key resolves
   under every Locale item; other stories keep toolbar's translations.

## Decision Outcome

Options 3 and 4 were chosen. Locale toolbar translates kit texts
through kit's ngx-translate adapter, and `withTranslations` gives
single story its own keys. Stories without `withTranslations` write own
texts as plain English, not keys, so only kit texts follow toolbar.

## Consequences

### Pros:

- Kit texts show in English and German through kit's own adapter.
- `no localization` shows raw keys, as app without localization sees.
- On story's own page, switch between English and Deutsch updates
  running story without remount.
- Every playground key, kit keys included, works without extra wiring.
- Story can resolve its own keys without touching other stories.
- Registry pages read same under every Locale item.

### Cons:

- Switch to or from `no localization` remounts story. That remount, and
  no remount between English and Deutsch, rely on renderer comparing
  templates: re-check both after Storybook upgrade.
- Storybook depends on playground files: dictionaries need merge script,
  text edits need restart, texts must move before playground removal.
- No rule says where new component's kit keys and German texts go.
- Only `en` and `de`; another language needs dictionary and config.
- Story texts that are not kit keys stay English under `Deutsch`.
- `withTranslations` story ignores Locale: every key shows map text or
  raw key.
