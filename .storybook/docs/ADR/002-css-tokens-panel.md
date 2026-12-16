# 002 Custom "CSS tokens" panel

- Status: Accepted
- Date: 2026-11-18

## Context and Problem Statement

Storybook had no way to edit kit `--ndwu-*` CSS tokens: changing token
meant editing code.

Theme classes declare every token again, and overlay panes (popovers,
dropdowns, tooltips, modals) carry own theme class, so value set on
`body` alone doesn't reach overlays. Storybook colour picker in Controls
panel has reset bug: after reset, it keeps showing old value. Stories
show different token sets. So override must win over theme classes,
reach overlays, survive theme switch and belong to one story.

## Considered Options

1. **[storybook-addon-cssprops](https://github.com/ljcl/storybook-addon-cssprops).**
   Rejected: writes values on `body`, so overlays keep theme values.
2. **Token rows in the Controls panel.** Rejected: picker reset bug
   can't be fixed there.
3. **Custom "CSS tokens" panel in `.storybook/addons/css-tokens/`.**
   Accepted: meets all four needs and remounts own picker on reset.

## Decision Outcome

Option 3 was chosen. "CSS tokens" panel is tab next to Controls; story
opts in with `meta.parameters.cssTokens`, list of token groups. How to
list component's tokens:
[Story recipes → CSS tokens](../../README.md#css-tokens).

## Consequences

### Pros:

- Any listed token editable without code changes, per story, in both themes.
- Overrides reach overlays and survive theme switches and re-renders.
- Defaults read from themes, not duplicated in parameters.
- No picker reset bug.
- Story adds tab with one parameter.

### Cons:

- About 580 lines of custom TypeScript.
- Uses `storybook/internal` APIs, may break on upgrades; `@types/react`
  must follow manager's React.
- Picker can't parse `var(...)` and drops `#` of hex inside longer values,
  so `var(...)` values typed by hand and such colours written as `rgb()`.
- Picker adds about 440 KB to manager bundle.
- Stories with Controls disabled get no tab.
- Overrides last only until page reloads.
