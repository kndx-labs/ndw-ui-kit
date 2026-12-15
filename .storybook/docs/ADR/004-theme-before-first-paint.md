# 004 Theme before the first paint

- Status: Accepted
- Date: 2026-11-03

## Context and Problem Statement

Kit has two themes, classes `ndwu-theme-light` and `ndwu-theme-dark`.
Popovers look up theme on trigger ancestors
([`theme-class.ts`](../../../src/lib/utils/theme-class.ts)); modals take
it from their `theme` option, else from `body`. Theme toolbar keeps its
value in `theme` global, Storybook value shared by all stories; link
carries value in URL `globals` parameter (`theme:dark`).

Theme must reach three parts of Storybook:

- stories in preview iframe;
- docs frame: React DOM outside stories, styled by Storybook theme, not
  by kit theme class;
- manager UI: outside preview iframe, without kit styles.

Problems:

- decorator that sets class after render leaves dialog opened on
  story load without theme;
- Storybook's bundles load after first paint, so theme applied only from
  them shows light frame first on reload or dark link. Head snippets,
  HTML that Storybook adds to `<head>` of manager and of preview iframe,
  run before first paint;
- backgrounds addon animates canvas colour over 0.3s, so in dark theme,
  accessibility (a11y) addon's axe checker could compare text with
  still-light background and report contrast errors that don't exist;
- toolbar used to switch only components, not manager UI and docs frame;
- story switch flashed light theme.

## Considered Options

1. **addon-themes' `withThemeByClassName`.** Rejected: sets class after
   render, so dialog opened on story load had no theme.
2. **Apply the theme only from the decorator** (first version of Theme
   toolbar with its own decorator). Rejected: decorator loads with
   Storybook's bundles after first paint, so reload or dark link
   showed light frame first.
3. **Head snippets in `manager-head.html` / `preview-head.html`.**
   Rejected: both snippets run same URL check. Two static HTML
   files would each hold copy of it; in `main.ts`
   they share one `IS_DARK_URL` expression.
4. **Head snippets in `main.ts` (`managerHead` / `previewHead`), a
   custom `withTheme` decorator on the addon-themes toolbar, the kit
   surface colour on the canvas with its animation off, a themed
   manager and a themed docs container.** Accepted: head snippets theme
   the frame before first paint, decorator themes story before it renders,
   and manager and docs frame follow toolbar.

## Decision Outcome

Option 4 was chosen. Head snippets set dark theme before first paint;
after load, decorator, manager and docs container follow Theme toolbar.

### Before the first paint

[`main.ts`](../../main.ts) adds inline scripts to manager and preview
heads (`managerHead` / `previewHead`). Before first paint they check URL
`globals` for `theme:dark` (`IS_DARK_URL` expression). Only `theme:dark`
checked: light is default, so light or missing value needs nothing
before first paint. With `theme:dark` present, manager script sets
`color-scheme: dark` on manager's `html`, preview script adds
`ndwu-theme-dark` to preview's `html`.

Style rule in `previewHead` paints `html`, `body`, `.sb-wrapper`,
`.sb-preparing-story` and `.sb-preparing-docs` with
`var(--ndwu-color-gray-0)` under `html.ndwu-theme-dark`, so loading
screens dark too. Rule stays active after loading: `withTheme`
keeps `ndwu-theme-dark` on `html` in dark theme, so rule also
paints canvas `body` (`.sb-show-main`).

Snippets hold no colour values. Manager script sets only `color-scheme`.
Preview rule uses kit token: kit stylesheet is render-blocking and comes
right after preview head, so token already has its dark value.

### Stories

Stories get theme from `withTheme` decorator
([`with-theme.decorator.ts`](../../decorators/with-theme.decorator.ts)).
Decorator:

- uses `@storybook/addon-themes` toolbar: registers `light` / `dark`
  names, reads `theme` global through addon's `DecoratorHelpers`;
- sets `ndwu-theme-*` class on `html` and `body` before story renders.
  Unknown values fall back to light;
- writes class on `html` too, because `previewHead` put `ndwu-theme-dark`
  there before first paint. Switch to light removes that class;
- sets `sb-no-transitions` class on `html` when story id changes,
  removes it two animation frames after decorator call.
  [`styles.scss`](../../styles.scss) turns off all transitions under
  `sb-no-transitions`, so components don't animate from light theme;
- doesn't set `sb-no-transitions` on Theme toolbar switch in one story.

### Canvas

Docs story blocks and canvas use kit surface colour of current theme:
[`preview.ts`](../../preview.ts) sets initial value of `backgrounds`
global to `surface`, `var(--ndwu-color-gray-0)`.
`styles.scss` turns off transition of `.sb-show-main` and `.docs-story`,
so colour changes at once.

### Manager UI

Manager UI follows Theme toolbar. [`manager.ts`](../../manager.ts) starts
with theme from URL `globals`, so dark link doesn't open light, and
switches it with `api.setOptions` on `SET_GLOBALS` / `GLOBALS_UPDATED`.

Themes come from `storybookTheme(globals)` in
[`theming/storybook-themes.ts`](../../theming/storybook-themes.ts): light
and dark `create()` themes with brand title, `colorSecondary` and logo.
Dark theme uses `logo-dark.svg`, white logo, because manager can't
recolour its logo with CSS `filter`, as home page does. Dark theme also
sets `appPreviewBg` to kit's dark background, so preview loader and
iframe not white. Manager is outside preview iframe and doesn't load kit
styles, so these colours are literals. Logo paths are relative
(`sb-assets/logo.svg` / `logo-dark.svg`), so logo also loads when
Storybook deployed under sub-path. `manager.ts` and
docs container share these themes.

### Docs frame

Docs frame uses `ThemedDocsContainer`
([`theming/themed-docs-container.ts`](../../theming/themed-docs-container.ts)),
set as `docs.container` in `preview.ts`: addon-docs `DocsContainer`
themed by `storybookTheme`. Container takes globals of page's primary
story; page without stories takes last globals seen on channel, event
bus between manager and preview (`SET_GLOBALS` / `GLOBALS_UPDATED`); their
first value comes from URL. Container switches theme on `GLOBALS_UPDATED`.

## Consequences

Possible future direction: default to OS colour scheme
(`prefers-color-scheme`). Would need check in both head snippets, in
`storybookTheme` and in decorator's default theme.

### Pros:

- Reload, dark link or story switch shows no light frame; dialogs opened
  on story load get theme.
- Manager UI, docs frame and components switch together.
- Components don't animate from light theme on story switch.
- axe reports no false contrast errors from canvas colour animation.
- Both head snippets live in `main.ts`, share one `IS_DARK_URL`
  expression; carry no colour values.

### Cons:

- Theme comes only from URL and toolbar, not from OS: light link opens
  light with OS in dark mode.
- Theme names, classes and manager colours (`#007bbe`, `#1e2533`) are
  literals in `main.ts`, `decorators/with-theme.decorator.ts` and
  `theming/storybook-themes.ts`, and URL `globals` parsed twice
  (`IS_DARK_URL`, `urlGlobals`): rename, new theme or kit colour change
  needs matching edits, and nothing checks them.
- Inline scripts are JavaScript inside TS template strings: no type
  checking, linting or formatting reaches them.
- In dark theme, `previewHead` rule, not backgrounds addon, paints canvas
  (`html.ndwu-theme-dark body` beats `.sb-show-main`, both `!important`).
  Both give `--ndwu-color-gray-0` today, but another Backgrounds option
  or a story's `parameters.backgrounds` would change canvas
  in light theme only.
- Transitions skipped for two animation frames after story switch, not
  until story has painted, so later render not covered; Theme switch
  within one story animates components (`ndwu-button` colours), and
  canvas colour change never animated.
- `manager.ts`, `theming/storybook-themes.ts` and
  `theming/themed-docs-container.ts` use `storybook/internal` APIs, which
  may break on upgrades; `@storybook/addon-themes` stays dependency.
