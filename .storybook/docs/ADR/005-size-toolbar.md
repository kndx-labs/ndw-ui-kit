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

So a host-directive component reads its size through the token. It does not
read the size from a CSS class on an ancestor, as it reads the theme. A Size
toolbar therefore has to provide the token around the story.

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
- a modal opens from code, not from a template, so a story can't render
  it;
- `NdwuAlertModalConfig` and `NdwuConfirmModalConfig` have no `injector`.

The root-injector behaviour of modals is the kit's own; this ADR doesn't
change it.

Problem: let the reader switch the size of every component in a story,
the content of modals included, with one toolbar, while each component
supports only some sizes.

## Considered Options

Options marked "Not evaluated" are listed for the record: the PRs of
this ADR did not compare them with the chosen option.

1. **Hide the sizes a story doesn't support in the built-in toolbar.**
   Rejected: the `globalTypes` toolbar has one item list for every story.
2. **A custom manager toolbar that shows only the story's
   `parameters.sizes`.** Not evaluated in PR #62. It would be custom
   manager code to maintain, and the stories of one docs page can list
   different sizes (`Core/Modal/Dialog`: `WithForm` and
   `OpenedForAccessibility` list L, XL and XXL, the other stories list
   none, which counts as every size).
3. **Each story passes `{injector: inject(Injector)}` itself**, PR #62's
   rule. Replaced in PR #77 by `sb-modal-opener`, a button component that
   opens the story's modal (see [Modals](#modals)): `inject()` works only
   in an injection context, so a story needs a component to call `inject()`
   from. The opener is that component for every modal story, and the opener
   closes its modals when the opener is destroyed.
4. **Provide `NDWU_SIZE_TOKEN` at the application level**
   (`applicationConfig`), as a getter over a signal the decorator sets.
   Not evaluated in PR #62 or PR #77. `NdwuModalService` builds the modal
   injector on the root injector, so this would reach every modal,
   `alert()` and `confirm()` included, without `config.injector`. But the
   token would be present in every story, and `() => NdwuSize` has no
   "no size" value: `component default` and an unsupported size would get
   a fixed size instead of the component's own fallback (`ndwu-file-upload`
   picks L or XL by its width only when no parent provides the token).
   A conditional variant, which adds the token only for a size the story
   supports, has neither drawback. It was not evaluated in PR #62 or PR #77
   either. Storybook's Angular renderer remounts a story on a template
   change, not on a change of `applicationConfig` providers, so this
   variant would also need a wrapper that changes the template when the
   token is added or removed.
5. **Derive `parameters.sizes` from the size arg**, e.g. `withSize`
   reading `argTypes.size.options`. Not evaluated in PR #62. A
   host-directive component would list its sizes once instead of twice
   (see [Cons](#cons)).
6. **Size toolbar with `sb-size-provider` providing `NDWU_SIZE_TOKEN`
   around the story, `parameters.sizes` with a "not supported" note, and
   `sb-modal-opener` handing its element injector to the story, which puts
   it into the modal config.** Chosen.

## Decision Outcome

The Size toolbar gives a story its size the way an app does, through
`NDWU_SIZE_TOKEN`:

- when the story supports the toolbar size, a decorator wraps the story
  in `sb-size-provider`, a component that provides the token;
- a story lists the sizes it supports in `parameters.sizes`; for any
  other size it shows a note and keeps its default size;
- a modal story opens its modal through `sb-modal-opener` and puts the
  opener's injector into the modal config, so the size reaches the
  modal content.

### Size toolbar

[`with-size.decorator.ts`](../../decorators/with-size.decorator.ts)
defines the `size` global: toolbar `Size`, icon `ruler`, items
`Size: component default` and `Size: S` / `L` / `XL` / `XXL` from
`NDWU_SIZE`, with `dynamicTitle`; its initial value is `component default`.
[`preview.ts`](../../preview.ts) registers `withSizeProviderImport`
(imports `SbSizeProviderComponent`) and `withSize` for every story.

`withSize` handles three cases:

- `component default`: no wrapper. A host-directive component takes the
  size the nearest kit provider in the story gives (`ndwu-form-container`,
  `ndwu-card`), else `XL`; a component with its own `size` input keeps its
  own default;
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
  story doesn't leave a dialog whose injector belongs to a destroyed view.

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
`sb-modal-form` sets no `size` on its form container, so the size from
`config.injector` applies. PR #77 checked that Size L reaches the form
fields and the footer button.

PR #112 added dialog stories that open a modal without the opener's
injector, or a modal the opener's `open` doesn't return:

- `CustomInjector` opens the same content with and without
  `config.injector`; without it the content can't resolve the provider
  from the story's `providers` and shows that the dialog uses the root
  injector;
- in `NestedDialogs` the content passes its own `Injector` as the child
  dialog's `config.injector`;
- `DialogOverDrawer` puts the opener's injector into the drawer config
  and into the dialog that a drawer footer button opens on top.

The opener closes only the modal its `open` returns, so `sb-modal-nested`
closes its child dialog when `sb-modal-nested` is destroyed, and
`DialogOverDrawer` returns a `close` that closes the dialog and the drawer.

How to write a modal story:
[Story recipes → Dialogs and drawers](../../README.md#dialogs-and-drawers).

### History

- PR #62 added the Size toolbar, its decorator, `sb-size-provider`,
  `SizeArg`, `sizeArgType` and `parameters.sizes`. Its description
  listed modals as a known issue: a modal got the toolbar size only
  when the story passed `{injector: inject(Injector)}`. PR #62 put
  this rule into `CONTRIBUTING.md`.
- PR #77 added `sb-modal-opener` and `story-modal.ts`: the opener hands its
  element injector to the story's `open` function, and the story puts the
  injector into the config as `config.injector`. PR #77 also replaced the
  injector rule in `CONTRIBUTING.md` with the modal pattern, which now lives
  in Story recipes (see [Modals](#modals)).

## Consequences

### Pros:

- Stories get the size the way an app does: through the same token
  `ndwu-form-container` provides.
- On a story's own page a switch between two sizes the story supports
  updates the running story without a remount.
- `component default` shows the component's own default.
- On a story that lists its sizes, an unsupported size is explained by a
  note on the canvas.
- A `size` on the component still wins, so a page can keep the toolbar
  off with an explicit `size`: the home page and the registry pages do.
- The content of dialog, drawer and template modals follows the Size
  toolbar.
- A remounted story leaves no dialog behind: the opener closes the
  modal its `open` returned, and a story that opens another
  modal closes it itself.

### Cons:

- Unsupported sizes stay in the toolbar; the reader sees a note, not a
  missing item.
- A host-directive component lists its sizes twice: in
  `sizeArgType(...)` and in `parameters.sizes` (option 5 would derive
  one from the other).
- A story without `parameters.sizes` counts as supporting every size. A
  component with its own `size` input (`ndwu-tabs`, `ndwu-spokes-loader`)
  has no `parameters.sizes` and doesn't read the token, so the toolbar
  wraps its story, nothing changes and no note appears. `withSize`
  treats an empty `sizes` array as "no size supported", so `sizes: []`
  on such a story would show the note; PR #62 did not consider this.
  A story of a host-directive component that leaves out `parameters.sizes`
  shows no note either.
- Every story's `open` function must put `injector` into the config; the
  Size toolbar reaches a modal only through it. `CustomInjector` leaves
  it out on its `With default injector` opener to show the root
  injector, so that dialog doesn't follow the Size toolbar.
- `NdwuAlertModalConfig` and `NdwuConfirmModalConfig` (`alert()`,
  `confirm()`) have no `injector`, so their buttons keep the default size.
- The opener closes only the modal its `open` returns. A story that
  opens a second modal must close it itself (`sb-modal-nested`,
  `DialogOverDrawer`), or a remount leaves that modal open.
- On a story's own page a Size switch other than one between two sizes the
  story supports changes the story's template, so Storybook remounts the
  story and `sb-modal-opener` closes an open dialog. On the docs page every
  Size switch remounts the story and closes the dialog. PR #77 saw a Size
  switch close an open dialog; it did not record which switch.
- The no-remount switch and the remount on a wrapper change depend on
  how Storybook's Angular renderer decides to remount a story today: on
  a template change, not on a prop change. After a Storybook or
  renderer upgrade, such as the planned move to `@storybook/angular-vite`
  ([README → Build](../../README.md#build)), both need checking again.
