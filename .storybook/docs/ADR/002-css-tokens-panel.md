# 002 Custom "CSS tokens" panel

- Status: Accepted
- Date: 2026-11-18

## Context and Problem Statement

Storybook had no way to edit kit `--ndwu-*` CSS tokens:
changing token meant editing code.

Kit theme emits component tokens on `:root` and again on
`.ndwu-theme-light` and `.ndwu-theme-dark`
([`themes.scss`](../../../src/lib/styles/themes.scss)). Charts theme
emits its tokens once, in one rule on
`:root, .ndwu-theme-light, .ndwu-theme-dark`
([`charts/styles/themes.scss`](../../../src/charts/styles/themes.scss)).
`withTheme` decorator puts class of theme picked in Theme toolbar on
`html` and `body`, and swaps class on every theme switch
([`with-theme.decorator.ts`](../../decorators/with-theme.decorator.ts)).

Overlay panes carry own theme class: popovers, dropdowns and tooltips
copy it from nearest themed ancestor of trigger
([`theme-class.ts`](../../../src/lib/utils/theme-class.ts)), modals take
it from their `theme` option or from `body`. Element with theme
class declares every token again, so value set on `body` alone
doesn't reach inside overlay.

In Controls panel, Storybook colour picker (`ColorControl`) has reset
bug: after reset, picker that was used keeps showing old value.

Stories show different components and token sets, so override made for
one story must not change another.

So token override must win over theme classes, reach overlays, survive
theme switch and belong to one story.

## Considered Options

1. **[storybook-addon-cssprops](https://github.com/ljcl/storybook-addon-cssprops).**
   Rejected: it writes values into `body` inline style, and theme class of
   each overlay pane declares tokens again, so overlays keep theme
   values; it also needs token defaults duplicated in story parameters.
2. **Token rows in the Controls panel.** Rejected: Controls panel
   renders picker itself, so nothing outside it can remount picker on
   reset, and reset bug stays; token rows also mix with component args.
   Earlier panel version worked this way, with `@sb/helpers/css-tokens`
   helper and `docs.controls.exclude`, and was removed before merge.
3. **Custom "CSS tokens" panel in `.storybook/addons/css-tokens/`.**
   Accepted: overrides win over theme classes, reach overlays, survive
   theme switches, belong to one story; it remounts own picker on reset.

## Decision Outcome

Option 3 was chosen. "CSS tokens" panel is tab next to Controls.
Storybook has two parts: manager (UI around story) and preview (iframe
that renders story); they exchange events over channel. Addon lives in
`.storybook/addons/css-tokens/`: `shared.ts` (ids, channel events,
types), `register.ts` (registers panel in manager;
[`manager.ts`](../../manager.ts) imports it), `panel.ts` (panel rows and
state) and `preview.ts` (applies overrides in preview). On every render,
`withCssTokens` decorator hands rendered story to addon's `preview.ts`;
Storybook [`preview.ts`](../../preview.ts) registers decorator
([`with-css-tokens.decorator.ts`](../../decorators/with-css-tokens.decorator.ts)).

Story opts in with `meta.parameters.cssTokens`: list of `CssTokenGroup`s
(`shared.ts`). Group has `title`, `keys`, optional `kind` (`'color'` by
default, or `'text'`) and optional `if: {arg, eq}` or `if: {arg, neq}`,
which shows group only while story arg equals (or doesn't equal) value:
e.g. one group per `variant`. Keys written without `--ndwu-`. Tab hidden
(`disabled`) when story has no `cssTokens` or has Controls disabled.
Reason for Controls condition not recorded.

Each row has five parts:

- token name, bold when token overridden;
- Default: token's text in last rule that declares it and has `:root`
  in its selector list, e.g. `var(--ndwu-color-brand-50)`;
- Current: for `color` group, swatch of computed value on `body`, with
  value as its tooltip; for `text` group, computed value as text;
- Value: `ColorControl` for `color` group, `TextControl` for `text`
  group, both from `@storybook/addon-docs/blocks`;
- reset button.

Panel's own toolbar has "Reset all" and "N overridden" count; both also
cover overrides of hidden groups. `color` group tokens picked or typed.
`text` group tokens (sizes, opacity, shadows) typed into text field.

Overrides kept per story id in `useAddonState` until page reloads:
another story starts clean; coming back restores them. Groups of
other variants hidden; their overrides kept but not applied until
their variant selected again.

How override reaches story:

1. Panel sends story's overrides to preview over channel (event
   `ndwu-css-tokens/set`). `register.ts` sends them again on
   `STORY_PREPARED`, also while panel hidden.
2. Addon's `preview.ts` writes values of shown groups into one rule in
   `<style id="sb-css-tokens">`. Rule has selector
   `:root, .ndwu-theme-light, .ndwu-theme-dark` and marks values
   `!important`, so they reach overlays and survive theme switches.
3. Addon's `preview.ts` sends each token's Default and Current back to
   panel (event `ndwu-css-tokens/values`).

Addon's `preview.ts` keeps last overrides it received. Re-render (arg
change, theme switch) applies them again at once; decorator only tells
addon's `preview.ts` which story, args and view mode are rendered. Docs
pages and stories without tokens get no overrides.

Panel works around picker reset bug with generation counter per row:
number that grows by one on every reset.

- Generation is part of React `key` of row's control, so after reset,
  `ColorControl` or `TextControl` remounts and drops value it holds.
- Picker debounces its changes for 200 ms, so change can arrive after
  reset. Such change carries old generation; panel drops it.

Implementation constraints:

- files are `.ts` with `createElement`: manager bundle uses classic JSX
  transform, and `.tsx` is outside lint and format globs;
- manager files use relative imports: manager bundler ignores `paths`;
- `@types/react` `~18.3` matches manager's React;
- preview's channel handler lives on `globalThis`, so hot module
  replacement (HMR) replaces it instead of adding second one.

How to list component's tokens:
[Story recipes → CSS tokens](../../README.md#css-tokens).

## Consequences

### Pros:

- Any listed token editable in Storybook without changing code, per
  story, in both themes.
- Overrides reach overlays and survive theme switches and re-renders.
- Defaults read from themes' `:root` rules, not duplicated in parameters.
- No picker reset bug.
- Story adds tab with one parameter.

### Cons:

- About 580 lines of custom TypeScript in `addons/css-tokens/`.
- `register.ts` and `panel.ts` use `storybook/internal` APIs, which may
  break on upgrades, and `@types/react` must follow manager's React.
- Picker can't parse `var(...)` (its swatch stays transparent) and drops
  first `#` of value with text besides hex colour (`var(--x, #fff)`,
  `inset 0 0 0 2px #fff`), so `var(...)` values typed by hand and such
  colours written as `rgb()`.
- Picker adds about 440 KB to manager bundle.
- Fixed stories (stories with Controls disabled) don't get tab.
- Overrides last only until page reloads.
