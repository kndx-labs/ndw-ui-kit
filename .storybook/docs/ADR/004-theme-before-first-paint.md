# 004 Theme before the first paint

- Status: Accepted
- Date: 2026-11-03

## Context and Problem Statement

Kit has two themes, classes `ndwu-theme-light` and `ndwu-theme-dark`.
Theme toolbar keeps value in `theme` global; link carries it in URL
`globals`. Theme must reach stories, docs frame and manager UI; last two
are styled by Storybook theme, not by kit class.

Storybook's bundles load after first paint, so theme applied only from
them shows light frame first on reload or dark link. Head snippets, HTML
that Storybook adds to `<head>`, run before first paint. Class set after
render leaves dialog opened on story load without theme. Story switch
flashed light theme, canvas colour animation could give false axe
contrast errors, and toolbar didn't switch manager UI and docs frame.

## Considered Options

1. **addon-themes' `withThemeByClassName`.** Rejected: sets class after
   render.
2. **Apply the theme only from the decorator** (first version of Theme
   toolbar with its own decorator). Rejected: runs after first paint.
3. **Head snippets in `manager-head.html` / `preview-head.html`.**
   Rejected: two static files would each copy same URL check.
4. **Head snippets in `main.ts` (`managerHead` / `previewHead`), a
   custom `withTheme` decorator on the addon-themes toolbar, the kit
   surface colour on the canvas with its animation off, a themed
   manager and a themed docs container.** Accepted: head snippets theme
   frame before first paint, decorator themes story before render, and
   all parts follow toolbar.

## Decision Outcome

Option 4 was chosen. Inline scripts in [`main.ts`](../../main.ts) check
URL `globals` for `theme:dark` and set dark theme before first paint;
light is default. After load, `withTheme` decorator, manager and docs
container follow Theme toolbar.

## Consequences

Possible future direction: default to OS colour scheme
(`prefers-color-scheme`).

### Pros:

- Reload, dark link or story switch shows no light frame; dialogs opened
  on story load get theme.
- Manager UI, docs frame and components switch together.
- Components don't animate from light theme on story switch.
- No false axe contrast errors from canvas colour animation.
- Both head snippets share one URL check and hold no colour values.

### Cons:

- Theme comes only from URL and toolbar: OS dark mode ignored.
- Theme names, classes and manager colours are literals in several files,
  URL `globals` parsed twice; changes need matching edits, unchecked.
- Inline scripts get no type checking, linting or formatting.
- In dark theme, head snippet rule, not backgrounds addon, paints
  canvas; same colour today, but other Backgrounds values would change
  canvas in light theme only.
- Transitions skipped for two animation frames, not until story paints;
  Theme switch within one story still animates components.
- Uses `storybook/internal` APIs, may break on upgrades;
  `@storybook/addon-themes` stays dependency.
