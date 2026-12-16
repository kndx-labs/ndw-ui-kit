# 005 Size toolbar through `NDWU_SIZE_TOKEN`

- Status: Accepted
- Date: 2026-11-03

## Context and Problem Statement

Most kit components get size from host directive: own `size`, else
nearest parent `NDWU_SIZE_TOKEN`, else `XL`. Theme comes from CSS class
on ancestor; size does not, so Size toolbar must provide token around
story. A few components have own `size` input and don't read token.

Not every component supports every size, but built-in Storybook toolbar
has one item list for every story. Modal opens from code with root
injector, so size provided around story doesn't reach it without
`config.injector`. Problem: let reader switch size of every
component in story, modal content included, with one toolbar, while
each supports only some sizes.

## Considered Options

1. **Hide the sizes a story doesn't support in the built-in toolbar.**
   Rejected: `globalTypes` toolbar has one item list for every story.
2. **Each story passes `{injector: inject(Injector)}` itself**, first
   rule. Replaced later by `sb-modal-opener` (see [Modals](#modals)):
   story needs component to call `inject()` from.
3. **Size toolbar that provides `NDWU_SIZE_TOKEN` around the story.**
   Accepted: token reaches story and modal content as in app; note
   explains unsupported size.

## Decision Outcome

Option 3 was chosen. For supported size, decorator wraps story in
`sb-size-provider`, which provides token; story lists supported sizes in
`parameters.sizes`, and any other size shows note and keeps default size.
Modal story opens modal through `sb-modal-opener` and puts opener's
injector into modal config, so size reaches modal content.

### Size toolbar

`Size: component default` adds no wrapper. Story of host-directive
component lists its sizes in `sizeArgType(...)` and `parameters.sizes`
([Story recipes → Args and argTypes](../../README.md#args-and-argtypes)).

### Modals

`sb-modal-opener` closes modals it opened when destroyed. How to write
modal story:
[Story recipes → Dialogs and drawers](../../README.md#dialogs-and-drawers).

## Consequences

Possible future direction: derive `parameters.sizes` from size arg, so
component lists its sizes once.

### Pros:

- Stories get size as app does, modal content included.
- On story's own page, switch between supported sizes updates story
  without remount.
- `component default` shows component's own default; on story that lists
  its sizes, unsupported size gets note.
- `size` set on component still wins over toolbar.

### Cons:

- Unsupported sizes stay in toolbar; component lists its sizes twice.
- Story without `parameters.sizes` counts as supporting every size, so
  switch may change nothing and show no note.
- Toolbar reaches modal only through `config.injector`; `alert()` and
  `confirm()` buttons keep default size.
- Opener closes only modal its `open` returns; story that opens second
  modal must close it itself.
- Template-changing switch and every docs-page switch remount story and
  close its modals.
- No-remount switch depends on Angular renderer behaviour; re-check
  after upgrade.
