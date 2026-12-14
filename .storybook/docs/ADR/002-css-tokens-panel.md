# 002 Own "CSS tokens" panel

- Status: Accepted
- Date: 2026-11-18
- Relevant PR(s): https://github.com/kndx-labs/ndw-ui-kit/pull/74

## Context and Problem Statement

Storybook had no way to edit the kit's `--ndwu-*` CSS tokens: changing a
token meant editing code.

The kit theme emits component tokens on `:root` and again on
`.ndwu-theme-light` and `.ndwu-theme-dark`
([`themes.scss`](../../../src/lib/styles/themes.scss)). The charts theme
emits its tokens once, in one rule on
`:root, .ndwu-theme-light, .ndwu-theme-dark`
([`charts/styles/themes.scss`](../../../src/charts/styles/themes.scss)).
`withTheme`
([`with-theme.decorator.ts`](../../decorators/with-theme.decorator.ts),
[ADR 004](004-theme-before-first-paint.md)) puts the theme class on
`html` and `body`.

Overlay panes carry their own theme class: popovers, dropdowns and
tooltips copy it from the nearest themed ancestor of the trigger
([`theme-class.ts`](../../../src/lib/utils/theme-class.ts)), modals take
it from their `theme` option or from `body`. An element with a theme
class declares every token again, so a value set on `body` alone does not
reach inside an overlay.

In the Controls panel, Storybook's colour picker (`ColorControl`) has a
reset bug: after a reset, a picker that was used keeps showing the old
value.

So a token override must win over the theme classes, reach overlays,
survive a theme switch and belong to one story.

## Considered Options

1. **[storybook-addon-cssprops](https://github.com/ljcl/storybook-addon-cssprops).**
   Rejected: it writes values into `body`'s inline style, and the theme
   class of each overlay pane declares the tokens again, so overlays keep
   the theme values; it also needs token defaults duplicated in story
   parameters.
2. **Token rows in the Controls panel.** Rejected: an earlier commit of
   PR #74 added the tokens to Controls as story args, mixed with the
   component's args, with a `@sb/helpers/css-tokens` helper and
   `docs.controls.exclude`; the PR removed all three before merge. The
   Controls panel renders the picker itself, so nothing outside it can
   remount the picker on reset, and the reset bug stays. The CSS tokens
   panel remounts its own picker (see Decision Outcome).
3. **Own "CSS tokens" panel in `.storybook/addons/css-tokens/`.** Chosen.

## Decision Outcome

Add a "CSS tokens" panel, a tab next to Controls. The addon lives in
`.storybook/addons/css-tokens/`: `shared.ts` (ids, channel events,
types), `register.ts` (registers the panel in the manager;
[`manager.ts`](../../manager.ts) imports it), `panel.ts` (the panel's
rows and state) and `preview.ts` (applies the overrides in the preview).
On every render the `withCssTokens` decorator
([`with-css-tokens.decorator.ts`](../../decorators/with-css-tokens.decorator.ts),
registered in the Storybook [`preview.ts`](../../preview.ts)) hands the
rendered story to the addon's `preview.ts`.

A story opts in with `meta.parameters.cssTokens`: a list of
`CssTokenGroup`s (`shared.ts`). A group has a `title`, `keys` and an
optional `if: {arg, eq}` or `if: {arg, neq}`, which shows the group only
while the story arg equals (or doesn't equal) the value: e.g. one group
per `variant`. Keys are written without `--ndwu-`. The tab is hidden
(`disabled`) when a story has no `cssTokens` or has Controls disabled.

Each row shows the token name (bold when overridden), Default (the
token's text in the last rule whose selector list includes `:root`, e.g.
`var(--ndwu-color-brand-50)`), Current (a swatch of the computed value on
`body`, with the value as its tooltip), Value (`ColorControl` from
`@storybook/addon-docs/blocks`) and a reset button. A toolbar has "Reset
all" and an "N overridden" count; both also cover the overrides of
hidden groups. Colour tokens are picked or typed; other tokens (sizes,
opacity, shadows) are typed into the picker's text field, and their
Current swatch shows no colour.

Overrides are kept per story id in `useAddonState` for the browser
session: another story starts clean, coming back restores them, a reload
clears them. Groups of other variants are hidden and their overrides pause
until that variant is selected again.

The panel sends the story's overrides to the preview over the channel
(`ndwu-css-tokens/set`); `register.ts` sends them again on
`STORY_PREPARED`, also while the panel is hidden. The addon's
`preview.ts` writes the active groups' values into one
`<style id="sb-css-tokens">` rule on
`:root, .ndwu-theme-light, .ndwu-theme-dark` with `!important`, so they
reach overlays and survive theme switches. Then it sends each token's
Default and Current back to the panel (`ndwu-css-tokens/values`). Docs
pages and stories without tokens get no overrides. The addon's
`preview.ts` keeps the last map, so a re-render (arg change, theme
switch) applies it again at once; the decorator only tells it which
story, args and view mode are rendered.

The panel keeps a generation counter per row. A reset bumps it: the new
generation is part of the picker's React `key`, so `ColorControl`
remounts and drops the value it holds, and a change the picker debounces
(200 ms) and sends after the reset carries the old generation and is
dropped. This keeps the Controls panel's reset bug out of the panel.
PR #74 did not weigh another input, such as a plain text field or a
native `<input type="color">`, against the picker's costs listed under
Cons.

Implementation constraints:

- files are `.ts` with `createElement`: the manager bundle uses the classic
  JSX transform, and `.tsx` is outside the lint and format globs;
- manager files use relative imports: the manager bundler ignores `paths`;
- `@types/react` `~18.3` matches the manager's React;
- the preview's channel handler lives on `globalThis`, so HMR replaces it
  instead of adding a second one.

How to list a component's tokens:
[Story recipes → CSS tokens](../../README.md#css-tokens).

## Consequences

### Pros:

- Any listed token can be edited in Storybook without changing code, per
  story, in both themes.
- Overrides reach overlays and survive theme switches and re-renders.
- Defaults are read from the themes' `:root` rules, not duplicated in
  parameters.
- No picker reset bug.
- A story adds the tab with one parameter. Used by `Core/Button/Button`,
  `Core/Button/Icon Button` and `Charts/Heat Strip`
  ([`ndwu-heat-strip.stories.ts`](../../../src/charts/heat-strip/ndwu-heat-strip.stories.ts)).

### Cons:

- Own code to maintain: about 550 lines of TypeScript in
  `addons/css-tokens/` at merge.
- `register.ts` and `panel.ts` use `storybook/internal` APIs, which may
  break on Storybook upgrades.
- `@types/react` must follow the manager's React version.
- The picker can't parse `var(...)`: its own swatch stays transparent. In
  a value that holds other text besides a hex colour (`var(--x, #fff)`,
  `inset 0 0 0 2px #fff`) it drops the first `#`. `var(...)` values are
  typed by hand, and colours inside other text are written as `rgb()`,
  which has no `#`.
- Value is a colour picker for every token: sizes, opacity and shadows
  are typed into its text field, and Current shows no colour for them.
- The colour picker from `@storybook/addon-docs/blocks` adds about 440 KB
  to the manager bundle.
- Only stories with Controls get the tab; fixed stories don't.
- Overrides last only for the browser session.
