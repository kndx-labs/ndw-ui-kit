# 004 Theme before the first paint

- Status: Accepted
- Date: 2026-11-03
- Relevant PR(s): https://github.com/kndx-labs/ndw-ui-kit/pull/62 https://github.com/kndx-labs/ndw-ui-kit/pull/92

## Context and Problem Statement

The kit has two themes, the classes `ndwu-theme-light` and
`ndwu-theme-dark`. Popovers look up the theme on ancestors of the
trigger ([`theme-class.ts`](../../../src/lib/utils/theme-class.ts));
modals take it from their `theme` option, else from `body`. The Theme
toolbar keeps its value in the `theme` global, a Storybook value shared
by all stories; a link carries the value in the URL `globals` parameter
(`theme:dark`).

The theme must reach three parts of Storybook:

- the stories in the preview iframe;
- the docs frame: React DOM outside the stories, which doesn't see the
  kit theme class;
- the manager UI: outside the preview iframe, without kit styles.

Problems:

- a decorator that sets the class after render leaves a dialog opened on
  story load without a theme;
- Storybook's bundles load after the first paint, so a theme applied only
  from them shows a light frame first on a reload or a dark link. Head
  snippets, HTML that Storybook adds to the `<head>` of the manager and
  of the preview iframe, run before the first paint;
- the backgrounds addon animates the canvas colour over 0.3s, so in the
  dark theme the accessibility (a11y) addon's axe checker could compare
  the text with the still-light background and report contrast errors
  that don't exist;
- before PR #92 the toolbar switched only the components, not the
  manager UI and the docs frame, and a story switch flashed the light
  theme.

## Considered Options

Options marked "Not evaluated" are listed for the record: the PRs of
this ADR did not compare them with the chosen option.

1. **addon-themes' `withThemeByClassName`.** Rejected: it sets the class
   after render, so a dialog opened on story load had no theme.
2. **Apply the theme only from the decorator** (the state after PR #62,
   which added the Theme toolbar with its own decorator). Rejected: the
   decorator loads with Storybook's bundles after the first paint, so a
   reload or a dark link showed a light frame first.
3. **Head snippets in `manager-head.html` / `preview-head.html`.**
   Rejected: both snippets run the same URL check. Two static HTML files
   would each hold a copy of it; in `main.ts` they share one `IS_DARK_URL`
   expression.
4. **Default to the OS colour scheme (`prefers-color-scheme`).** Not
   evaluated in PR #92, which reads the theme only from the URL and the
   toolbar. It would need a `prefers-color-scheme` check in both head
   snippets, in `storybookTheme` and in the decorator's default theme.
5. **A community dark-mode addon (`storybook-dark-mode`).** Not
   evaluated in PR #62 or PR #92.
6. **Head snippets in `main.ts` (`managerHead` / `previewHead`), a
   custom `withTheme` decorator on the addon-themes toolbar, the kit
   surface colour on the canvas with its animation off, a themed
   manager and a themed docs container.** Chosen.

## Decision Outcome

PR #62 added the Theme toolbar with its own decorator and the kit surface
colour on the canvas, with its colour animation off. PR #92 added the head
snippets, the class on `html`, the `sb-no-transitions` guard on a story
switch and the themed manager and docs container.

### Before the first paint

[`main.ts`](../../main.ts) adds inline scripts to the manager and preview
heads (`managerHead` / `previewHead`). Before the first paint they check
the URL `globals` for `theme:dark` (the `IS_DARK_URL` expression). Only
`theme:dark` is checked: light is the default, so a light or missing
value needs nothing before the first paint. When `theme:dark` is there,
the manager script sets `color-scheme: dark` on the manager's `html`,
and the preview script adds `ndwu-theme-dark` to the preview's `html`.

A style rule in `previewHead` paints `html`, `body`, `.sb-wrapper`,
`.sb-preparing-story` and `.sb-preparing-docs` with
`var(--ndwu-color-gray-0)` under `html.ndwu-theme-dark`, so the loading
screens are dark too. The rule stays active after loading: `withTheme`
keeps `ndwu-theme-dark` on `html` in the dark theme, so the rule also
paints the canvas `body` (`.sb-show-main`). The snippets hold no colour
values: the kit stylesheet is render-blocking and comes right after the
preview head, so the token already has its dark value.

### Stories

Stories get the theme from the `withTheme` decorator
([`with-theme.decorator.ts`](../../decorators/with-theme.decorator.ts)).
The decorator:

- uses the `@storybook/addon-themes` toolbar: it registers the `light`
  / `dark` names and reads the `theme` global through the addon's
  `DecoratorHelpers`;
- sets the `ndwu-theme-*` class on `html` and `body` before the story
  renders. Unknown values fall back to light;
- writes the class on `html` too, because `previewHead` put
  `ndwu-theme-dark` there before the first paint. A switch to light
  removes that class;
- sets the `sb-no-transitions` class on `html` when the story id
  changes, and removes the class two animation frames after the
  decorator call. [`styles.scss`](../../styles.scss) turns off all
  transitions under `sb-no-transitions`, so components don't animate
  from the light theme;
- doesn't set `sb-no-transitions` on a Theme toolbar
  switch within one story.

### Canvas

The canvas and the docs story blocks use the kit surface colour of the
current theme: [`preview.ts`](../../preview.ts) sets the initial value of
the `backgrounds` global to `surface`, `var(--ndwu-color-gray-0)`.
`styles.scss` turns off the transition of `.sb-show-main` and
`.docs-story`, so the colour changes at once.

### Manager UI

The manager UI follows the Theme toolbar. [`manager.ts`](../../manager.ts)
starts with the theme from the URL `globals`, so a dark link doesn't open
light, and switches it with `api.setOptions` on `SET_GLOBALS` /
`GLOBALS_UPDATED`.

The themes come from `storybookTheme(globals)` in
[`theming/storybook-themes.ts`](../../theming/storybook-themes.ts): light
and dark `create()` themes with the brand title, `colorSecondary` and the
logo. The dark theme uses `logo-dark.svg`, a white logo, because the
manager can't recolour its logo with a CSS `filter`, as the home page
does. The dark theme also sets `appPreviewBg` to the kit's dark
background, so the preview loader and iframe are not white. The manager is
outside the preview iframe and doesn't load kit styles, so these colours
are literals. The logo paths are relative (`sb-assets/logo.svg` /
`logo-dark.svg`), so the logo also loads when Storybook is deployed under
a sub-path. `manager.ts` and the docs container share these themes.

### Docs frame

The docs frame uses `ThemedDocsContainer`
([`theming/themed-docs-container.ts`](../../theming/themed-docs-container.ts)),
set as `docs.container` in `preview.ts`: the addon-docs `DocsContainer`
themed by `storybookTheme`. It takes the globals of the page's primary
story; a page without stories takes the last globals seen on the channel,
the event bus between the manager and the preview (`SET_GLOBALS` /
`GLOBALS_UPDATED`); their first value comes from the URL. The container
switches the theme on `GLOBALS_UPDATED`.

## Consequences

### Pros:

- A reload, a dark link or a story switch shows no light frame. PR #92
  checked a reload of `Button / Default`, `Button / Docs` and
  `Guides/AI Agents` with the OS in dark and in light mode, and switching
  between `Password Input Field` stories.
- Dialogs opened on story load get the theme.
- The manager UI, the docs frame and the components switch together.
- Components don't animate from the light theme on a story switch.
- axe reports no false contrast errors from the canvas colour animation.
- Both head snippets live in `main.ts` and share one `IS_DARK_URL`
  expression; they carry no colour values.

### Cons:

- The theme comes only from the URL and the toolbar, not from the OS: a
  light link opens light with the OS in dark mode.
- The manager themes use colour literals (`#007bbe`, `#1e2533`), not kit
  tokens.
- The theme names and values are repeated as string literals in three
  files, and nothing checks the files against each other:
  - `main.ts`: the `theme:dark` URL value and the class
    `ndwu-theme-dark`;
  - `decorators/with-theme.decorator.ts`: the theme names and classes;
  - `theming/storybook-themes.ts`: the `theme` global, the `dark`
    value and the parsing of the URL `globals`.

  A rename or a new theme needs matching edits in all three files.
- The URL `globals` are parsed twice: by the inline `IS_DARK_URL`
  string in `main.ts` and by `urlGlobals`.
- The inline scripts are JavaScript inside TS template strings in
  `main.ts`: no type checking, linting or formatting reaches them.
- The `previewHead` style rule stays active after loading. In the dark
  theme this rule, not the backgrounds addon, sets the canvas background
  colour: `html.ndwu-theme-dark body` is more specific than the addon's
  `.sb-show-main`, and both are `!important`. Today both give
  `--ndwu-color-gray-0`; another Backgrounds option or a story's
  `parameters.backgrounds` would change the canvas in the light theme only.
- `manager.ts`, `theming/storybook-themes.ts` and
  `theming/themed-docs-container.ts` use `storybook/internal` APIs, which
  may break on Storybook upgrades.
- PR #62 lists a known issue: an overlay that is already open keeps its old
  theme until it opens again.
- Transitions of the story are skipped for two animation frames after a
  story switch, and the canvas colour change is not animated.
- `sb-no-transitions` is set on a story switch only: on a Theme toolbar
  switch within one story, components with transitions (such as the
  colours of `ndwu-button`) animate to the new theme. The class is
  removed two animation frames after the decorator call, not when the
  story has painted, so a story that renders later is not covered.
- `@storybook/addon-themes` stays a dependency for the toolbar and
  `DecoratorHelpers`.
