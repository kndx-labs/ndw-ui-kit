# 005 Size toolbar through `NDWU_SIZE_TOKEN`

- Status: Accepted
- Date: 2026-11-03
- Relevant PR(s): https://github.com/kndx-labs/ndw-ui-kit/pull/62 https://github.com/kndx-labs/ndw-ui-kit/pull/77 https://github.com/kndx-labs/ndw-ui-kit/pull/112

## Context and Problem Statement

Kit components get their size from the `NdwuSizeDirective` host directive
([`ndwu-size.directive.ts`](../../../src/lib/core/directives/ndwu-size.directive.ts)).
This ADR calls a component with this host directive a host-directive
component. The directive takes the first size it finds:

1. the component's own `size`;
2. the nearest parent `NDWU_SIZE_TOKEN`;
3. `XL`.

The value of `NDWU_SIZE_TOKEN` is a getter, `() => NdwuSize`
([`size-context.token.ts`](../../../src/lib/core/tokens/size-context.token.ts)).
These components provide the token:

- `ndwu-form-container`, from its own size;
- card, chip, tag and badge;
- the table paginator and the table toolbar;
- the empty state;
- the file upload and its file item.

So a host-directive component reads its size through the token. The theme
comes from a CSS class on an ancestor; the size does not. A Size toolbar
therefore has to provide the token around the story.

A few components have their own `size` input instead of the host
directive and don't read the token:

- `ndwu-tabs` and `ndwu-tab-item` (default `L`);
- `ndwu-router-loader` (`L` or `XL`, default `XL`);
- `ndwu-spokes-loader` (a number).

Other constraints:

- not every component supports every size;
- `size` comes from a host directive, not from the component class, so
  Storybook's `Meta<Component>` doesn't see it;
- the built-in Storybook toolbar (`globalTypes`) has one item list for
  every story;
- `NdwuModalService` is `providedIn: 'root'` and builds the modal injector
  with `parent: config.injector ?? this.injector`, where `this.injector`
  is the root injector
  ([`ndwu-modal.service.ts`](../../../src/lib/core/components/modal/ndwu-modal.service.ts)).
  Without `config.injector` a dialog or drawer is outside the story's
  providers, so a size provided around the story doesn't reach it;
- a modal opens from code, not from a template, so a story can't render it;
- `NdwuAlertModalConfig` and `NdwuConfirmModalConfig` have no `injector`.

The root-injector behaviour of modals is the kit's own;
this ADR doesn't change it.

Problem: let the reader switch the size of every component in a story,
the content of modals included, with one toolbar, while each component
supports only some sizes.

## Considered Options

1. **Hide the sizes a story doesn't support in the built-in toolbar.**
   Rejected: the `globalTypes` toolbar has one item list for every story.
2. **Each story passes `{injector: inject(Injector)}` itself**, PR #62's
   rule. Replaced in PR #77 by `sb-modal-opener`, a button component that
   opens the story's modal (see [Modals](#modals)): `inject()` works only
   in an injection context, so a story needs a component to call `inject()`
   from. The opener is that component for every modal story, and the opener
   closes its modals when the opener is destroyed.
3. **Size toolbar that provides `NDWU_SIZE_TOKEN` around the story.**
   `sb-size-provider` provides the token, `parameters.sizes` lists the
   sizes a story supports and a note covers the rest, and
   `sb-modal-opener` hands its element injector to the story, which
   puts it into the modal config. Accepted: the token reaches the
   story and, through the opener's injector, the modal content, as
   in an app, and the note explains a size the story doesn't support.

## Decision Outcome

Option 3 was chosen. The Size toolbar gives a story its size the way an
app does, through `NDWU_SIZE_TOKEN`:

- when the story supports the toolbar size, a decorator wraps the story
  in `sb-size-provider`, a component that provides the token;
- a story lists the sizes it supports in `parameters.sizes`; for any
  other size it shows a note and keeps its default size;
- a modal story opens its modal through `sb-modal-opener` and puts
  the opener's injector into the modal config, so the size
  reaches the modal content.

### Size toolbar

[`with-size.decorator.ts`](../../decorators/with-size.decorator.ts)
defines the `size` global: toolbar `Size`, icon `ruler`, items
`Size: component default` and `Size: S` / `L` / `XL` / `XXL` from
`NDWU_SIZE`, with `dynamicTitle`; it starts at `Size: component default`.
[`preview.ts`](../../preview.ts) registers `withSizeProviderImport`
(imports `SbSizeProviderComponent`) and `withSize` for every story.

`withSize` handles three cases:

- `component default`: no wrapper. A host-directive component takes the
  size the nearest kit provider in the story gives (`ndwu-form-container`,
  `ndwu-card`), else `XL`; a component with its own `size` input
  keeps its own default;
- a size from the story's `parameters.sizes`: the story is wrapped in
  `sb-size-provider` with its `sbToolbarSize` input set to that size. A
  story without a `sizes` array counts as supporting every size;
- any other size: no wrapper, and the note "Size X is not supported by
  this component; it uses its default size." (`sb-note`) above the story.

[`size-provider.component.ts`](../../decorators/size-provider.component.ts)
is `sb-size-provider` (`SbSizeProviderComponent`), a `display: contents`
component that provides `NDWU_SIZE_TOKEN` as `() => sbToolbarSize()`, a
getter that reads the `sbToolbarSize` input signal.

On a switch between two sizes the story supports, the decorator returns
the same template, and only the `sbToolbarSize` prop changes. On the
story's own page Storybook then pushes the new prop, and the running
story updates without a remount: Storybook doesn't destroy the story
and render it again. The docs page remounts the story on every update
of args or globals, a toolbar switch included. Any other switch changes
the template, so Storybook remounts the story on both pages. A `size` set
on the component wins over the toolbar.

Story args: `SizeArg` ([`story-args.ts`](../../helpers/story-args.ts)) adds
the `size` of the host directive, which `Meta<Component>` doesn't see.
`sizeArgType(sizes)` ([`arg-types.ts`](../../helpers/arg-types.ts)) offers
`inherit` (`undefined`) and then the sizes the component supports; `inherit`
takes the size from the Size toolbar or the nearest size provider, else
`XL`. Each story passes its own list, because not every component supports
every size. The story file of a host-directive component adds `SizeArg`,
`sizeArgType(<supported sizes>)` and the same list in `parameters.sizes`;
the story file of a component with its own `size` input doesn't
([Story recipes → Args and argTypes](../../README.md#args-and-argtypes)).
`ndwu-button.stories.ts` is the example to follow (`sizes: SIZES`).

### Modals

[`modal-opener.component.ts`](../../helpers/modal-opener.component.ts)
is `sb-modal-opener`: an `ndwu-button` that calls the story's `open`
function with `{modal, injector, viewContainerRef, template}` and emits
the `afterClosed$` result as `closed`.

- It is a component because a component can inject `NdwuModalService`,
  its own element injector and a `ViewContainerRef` for `openTemplate`.
  Its element injector sits inside `sb-size-provider`, so passing it as
  `config.injector` lets the Size toolbar reach the modal.
- `open` is a function, because one function covers every call form:
  `alert`, `confirm`, `openDialog`, `openDrawer`, `openTemplate` and
  follow-up calls on the ref.
- It closes the modals it opened when it is destroyed, so a remounted
  story doesn't leave a modal whose injector belongs to a destroyed view.

Stories use it through `withModalOpener` and
`modalOpener(label, open, template?)` from
[`story-modal.ts`](../../helpers/story-modal.ts). The dialog stories
([`ndwu-dialog-container.stories.ts`](../../../src/lib/core/components/modal/dialog/ndwu-dialog-container.stories.ts))
spread `injector` into the config: `openDialogWith` (for `openDialog`) and
`openTemplateWith` (for `openTemplate`) build the `open` function from a
config and add `injector` to it, and the loading, async and
`DialogOverDrawer` stories add it inline. The drawer stories do the same
with `openDrawerWith` and `openTemplateDrawerWith`. `WithForm` and
`OpenedForAccessibility` declare `sizes: FIELD_SIZES` (L, XL, XXL);
`sb-modal-form` sets no `size` on its form container, so the
size from `config.injector` applies.

Some dialog stories open a modal without the opener's injector, or a
modal the opener's `open` doesn't return:

- `CustomInjector` opens the same content with and without
  `config.injector`; without it the content can't resolve the
  provider from the story's `providers` and shows that the dialog
  uses the root injector;
- in `NestedDialogs` the content passes its own `Injector` as
  the child dialog's `config.injector`;
- `DialogOverDrawer` puts the opener's injector into the drawer config
  and into the dialog that a drawer footer button opens on top.

The opener closes only the modal its `open` returns, so `sb-modal-nested`
closes its child dialog when `sb-modal-nested` is destroyed, and
`DialogOverDrawer` returns a `close` that closes the dialog and the drawer.

How to write a modal story:
[Story recipes → Dialogs and drawers](../../README.md#dialogs-and-drawers).

## Consequences

A possible future direction: derive `parameters.sizes` from the size
arg, e.g. `withSize` reading `argTypes.size.options`, so a host-directive
component lists its sizes once.

### Pros:

- Stories get the size the way an app does: through the same token
  `ndwu-form-container` provides; the content of dialog, drawer and
  template modals follows the Size toolbar too.
- On a story's own page a switch between two sizes the story supports
  updates the running story without a remount.
- `component default` shows the component's own default, and on a story
  that lists its sizes an unsupported size gets a note on the canvas.
- A `size` on the component still wins, so a page can keep the toolbar
  off with an explicit `size`: the home page and the registry pages do.

### Cons:

- Unsupported sizes stay in the toolbar (the reader sees a note, not a
  missing item), and a host-directive component lists its sizes twice:
  in `sizeArgType(...)` and in `parameters.sizes`.
- A story without `parameters.sizes` counts as supporting every size, so
  an `ndwu-tabs` or `ndwu-spokes-loader` story changes nothing on a switch
  and shows no note, nor does a host-directive story that leaves the list
  out; `sizes: []` would show the note.
- The Size toolbar reaches a modal only through `config.injector`, which
  every `open` must set; `alert()` and `confirm()` configs have no
  `injector`, so their buttons keep the default size.
- The opener closes only the modal its `open` returns: a story that
  opens a second modal (`sb-modal-nested`, `DialogOverDrawer`) must
  close it itself, or a remount leaves that modal open.
- Any Size switch that changes the template, and every switch on the docs
  page, remounts the story, and `sb-modal-opener` closes its open modals.
- The no-remount switch depends on the Angular renderer remounting on a
  template change, not on a prop change; re-check it after an upgrade
  such as the move to `@storybook/angular-vite`
  ([README → Build](../../README.md#build)).
