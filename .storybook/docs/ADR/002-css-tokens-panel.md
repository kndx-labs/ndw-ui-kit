# 002 Custom "CSS tokens" panel

- Status: Accepted
- Date: 2026-11-18
- Relevant PR(s): https://github.com/kndx-labs/ndw-ui-kit/pull/74 https://github.com/kndx-labs/ndw-ui-kit/pull/119

## Context and Problem Statement

Storybook had no way to edit the kit's `--ndwu-*` CSS tokens: changing a
token meant editing code.

The kit theme emits component tokens on `:root` and again on
`.ndwu-theme-light` and `.ndwu-theme-dark`
([`themes.scss`](../../../src/lib/styles/themes.scss)). The charts theme
emits its tokens once, in one rule on
`:root, .ndwu-theme-light, .ndwu-theme-dark`
([`charts/styles/themes.scss`](../../../src/charts/styles/themes.scss)).
The `withTheme` decorator puts the class of the theme picked in the Theme
toolbar on `html` and `body`, and swaps the class on every theme switch
([`with-theme.decorator.ts`](../../decorators/with-theme.decorator.ts)).

Overlay panes carry their own theme class: popovers, dropdowns and
tooltips copy it from the nearest themed ancestor of the trigger
([`theme-class.ts`](../../../src/lib/utils/theme-class.ts)), modals take
it from their `theme` option or from `body`. An element with a theme
class declares every token again, so a value set on `body` alone does not
reach inside an overlay.

In the Controls panel, Storybook's colour picker (`ColorControl`) has a
reset bug: after a reset, a picker that was used keeps showing the old
value.

Stories show different components and token sets, so an override made
for one story must not change another.

So a token override must win over the theme classes, reach overlays,
survive a theme switch and belong to one story.

## Considered Options

1. **[storybook-addon-cssprops](https://github.com/ljcl/storybook-addon-cssprops).**
   Rejected: it writes values into `body`'s inline style, and the theme
   class of each overlay pane declares the tokens again, so overlays keep
   the theme values; it also needs token defaults duplicated in story
   parameters.
2. **Token rows in the Controls panel.** Rejected: the Controls panel
   renders the picker itself, so nothing outside it can remount the
   picker on reset, and the reset bug stays; the token rows also mix
   with the component's args. An earlier commit of PR #74 worked this
   way, with a `@sb/helpers/css-tokens` helper and
   `docs.controls.exclude`; the PR removed all of it before merge.
3. **Custom "CSS tokens" panel in `.storybook/addons/css-tokens/`.**
   Accepted: its overrides win over the theme classes, reach overlays,
   survive theme switches and belong to one story, and it remounts its
   own picker on reset.

## Decision Outcome

Option 3 was chosen. The "CSS tokens" panel is a tab next to Controls.
Storybook has two parts: the manager (the UI around the story) and the
preview (the iframe that renders the story); they exchange events over a
channel. The addon lives in `.storybook/addons/css-tokens/`: `shared.ts`
(ids, channel events, types), `register.ts` (registers the panel in the
manager; [`manager.ts`](../../manager.ts) imports it), `panel.ts` (the
panel's rows and state) and `preview.ts` (applies the overrides
in the preview). On every render the `withCssTokens` decorator
([`with-css-tokens.decorator.ts`](../../decorators/with-css-tokens.decorator.ts),
registered in the Storybook [`preview.ts`](../../preview.ts)) hands the
rendered story to the addon's `preview.ts`.

A story opts in with `meta.parameters.cssTokens`: a list of
`CssTokenGroup`s (`shared.ts`). A group has a `title`, `keys`, an
optional `kind` (`'color'` by default, or `'text'`) and an optional
`if: {arg, eq}` or `if: {arg, neq}`, which shows the group only while
the story arg equals (or doesn't equal) the value: e.g. one group per
`variant`. Keys are written without `--ndwu-`. The tab is hidden
(`disabled`) when a story has no `cssTokens` or has Controls disabled.
The reason for the Controls condition is not recorded.

Each row has five parts:

- the token name, bold when the token is overridden;
- Default: the token's text in the last rule that declares it and has
  `:root` in its selector list, e.g. `var(--ndwu-color-brand-50)`;
- Current: for a `color` group, a swatch of the computed value on
  `body`, with the value as its tooltip; for a `text` group, the
  computed value as text;
- Value: `ColorControl` for a `color` group, `TextControl` for a `text`
  group, both from `@storybook/addon-docs/blocks`;
- a reset button.

The panel's own toolbar has "Reset all" and an "N overridden" count;
both also cover the overrides of hidden groups. Tokens of a `color`
group are picked or typed. Tokens of a `text` group (sizes, opacity,
shadows) are typed into a text field.

Overrides are kept per story id in `useAddonState` until the page
reloads: another story starts clean, and coming back restores them.
Groups of other variants are hidden; their overrides are kept but not
applied until their variant is selected again.

How an override reaches the story:

1. The panel sends the story's overrides to the preview over the
   channel (event `ndwu-css-tokens/set`). `register.ts` sends them
   again on `STORY_PREPARED`, also while the panel is hidden.
2. The addon's `preview.ts` writes the values of the shown groups into
   one rule in `<style id="sb-css-tokens">`. The rule has the selector
   `:root, .ndwu-theme-light, .ndwu-theme-dark` and marks the values
   `!important`, so they reach overlays and survive theme switches.
3. The addon's `preview.ts` sends each token's Default and Current back
   to the panel (event `ndwu-css-tokens/values`).

The addon's `preview.ts` keeps the last overrides it received. A
re-render (arg change, theme switch) applies them again at once; the
decorator only tells the addon's `preview.ts` which story, args and
view mode are rendered. Docs pages and stories without tokens get no
overrides.

The panel works around the picker's reset bug with a generation counter
per row: a number that grows by one on every reset.

- The generation is part of the React `key` of the row's control, so
  after a reset `ColorControl` or `TextControl` remounts and drops
  the value it holds.
- The picker debounces its changes for 200 ms, so a change can arrive
  after the reset. Such a change carries the old generation, and the
  panel drops it.

Implementation constraints:

- files are `.ts` with `createElement`: the manager bundle uses the classic
  JSX transform, and `.tsx` is outside the lint and format globs;
- manager files use relative imports: the manager bundler ignores `paths`;
- `@types/react` `~18.3` matches the manager's React;
- the preview's channel handler lives on `globalThis`, so hot module
  replacement (HMR) replaces it instead of adding a second one.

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
- A story adds the tab with one parameter.

### Cons:

- About 580 lines of custom TypeScript in `addons/css-tokens/`.
- `register.ts` and `panel.ts` use `storybook/internal` APIs, which may
  break on upgrades, and `@types/react` must follow the manager's React.
- The picker can't parse `var(...)` (its swatch stays transparent) and
  drops the first `#` of a value with text besides a hex colour
  (`var(--x, #fff)`, `inset 0 0 0 2px #fff`), so `var(...)` values are
  typed by hand and such colours are written as `rgb()`.
- The picker adds about 440 KB to the manager bundle.
- Fixed stories (stories with Controls disabled) don't get the tab.
- Overrides last only until the page reloads.
