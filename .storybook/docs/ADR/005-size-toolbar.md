# 005 Size toolbar through `NDWU_SIZE_TOKEN`

- Status: Accepted
- Date: 2026-11-03

## Context and Problem Statement

Kit components get size from `NdwuSizeDirective` host directive
([`ndwu-size.directive.ts`](../../../src/lib/core/directives/ndwu-size.directive.ts)).
This ADR calls such component "host-directive component". Directive takes
first size it finds:

1. component's own `size`;
2. nearest parent `NDWU_SIZE_TOKEN`;
3. `XL`.

`NDWU_SIZE_TOKEN` value is getter, `() => NdwuSize`
([`size-context.token.ts`](../../../src/lib/core/tokens/size-context.token.ts)).
These components provide token:

- `ndwu-form-container`, from its own size;
- card, chip, tag and badge;
- table paginator and table toolbar;
- empty state;
- file upload and its file item.

So host-directive component reads size through token. Theme comes from
CSS class on ancestor; size does not. Size toolbar therefore must
provide token around story.

A few components have own `size` input instead of host directive
and don't read token:

- `ndwu-tabs` and `ndwu-tab-item` (default `L`);
- `ndwu-router-loader` (`L` or `XL`, default `XL`);
- `ndwu-spokes-loader` (number).

Other constraints:

- not every component supports every size;
- `size` comes from host directive, not component class, so Storybook's
  `Meta<Component>` doesn't see it;
- built-in Storybook toolbar (`globalTypes`) has one item
  list for every story;
- `NdwuModalService` is `providedIn: 'root'`, builds modal injector
  with `parent: config.injector ?? this.injector`, where
  `this.injector` is root injector
  ([`ndwu-modal.service.ts`](../../../src/lib/core/components/modal/ndwu-modal.service.ts)).
  Without `config.injector`, dialog or drawer sits outside story's
  providers, so size provided around story doesn't reach it;
- modal opens from code, not template, so story can't render it;
- `NdwuAlertModalConfig` and `NdwuConfirmModalConfig` have no `injector`.

Modal root-injector behaviour is kit's own; this ADR doesn't change it.

Problem: let reader switch size of every component in story, modal
content included, with one toolbar, while each component
supports only some sizes.

## Considered Options

1. **Hide the sizes a story doesn't support in the built-in toolbar.**
   Rejected: `globalTypes` toolbar has one item list for every story.
2. **Each story passes `{injector: inject(Injector)}` itself**, first
   rule. Replaced later by `sb-modal-opener`, button component that
   opens story's modal (see [Modals](#modals)): `inject()` works only in
   injection context, so story needs component to call `inject()` from.
   Opener is that component for every modal story, and opener closes
   its modals when destroyed.
3. **Size toolbar that provides `NDWU_SIZE_TOKEN` around the story.**
   `sb-size-provider` provides token, `parameters.sizes` lists supported
   sizes and note covers rest, and `sb-modal-opener` hands its element
   injector to story, which puts it into modal config. Accepted: token
   reaches story and, through opener's injector, modal content, as in
   app; note explains unsupported size.

## Decision Outcome

Option 3 was chosen. Through `NDWU_SIZE_TOKEN`, Size toolbar gives
story its size as app does:

- when story supports toolbar size, decorator wraps story in
  `sb-size-provider`, component that provides token;
- story lists sizes it supports in `parameters.sizes`; for any other size
  it shows note and keeps default size;
- modal story opens modal through `sb-modal-opener`, puts opener's
  injector into modal config, so size reaches modal content.

### Size toolbar

[`with-size.decorator.ts`](../../decorators/with-size.decorator.ts)
defines `size` global: toolbar `Size`, icon `ruler`, items
`Size: component default` and `Size: S` / `L` / `XL` / `XXL` from
`NDWU_SIZE`, with `dynamicTitle`; starts at `Size: component default`.
[`preview.ts`](../../preview.ts) registers `withSizeProviderImport`
(imports `SbSizeProviderComponent`) and `withSize` for every story.

`withSize` handles three cases:

- `component default`: no wrapper. Host-directive component takes size
  from nearest kit provider in story (`ndwu-form-container`, `ndwu-card`),
  else `XL`; component with own `size` input keeps own default;
- size from story's `parameters.sizes`: story wrapped in
  `sb-size-provider` with its `sbToolbarSize` input set to that size. Story
  without `sizes` array counts as supporting every size;
- any other size: no wrapper, and note "Size X is not supported by this
  component; it uses its default size." (`sb-note`) above story.

[`size-provider.component.ts`](../../decorators/size-provider.component.ts)
is `sb-size-provider` (`SbSizeProviderComponent`), `display: contents`
component that provides `NDWU_SIZE_TOKEN` as `() => sbToolbarSize()`,
getter reading `sbToolbarSize` input signal.

On switch between two supported sizes, decorator returns same
template, only `sbToolbarSize` prop changes. On story's own page
Storybook then pushes new prop, and running story updates without remount:
Storybook doesn't destroy story and render it again. Docs page remounts
story on every args or globals update, toolbar switch included. Any
other switch changes template, so Storybook remounts story on both
pages. `size` set on component wins over toolbar.

Story args: `SizeArg` ([`story-args.ts`](../../helpers/story-args.ts))
adds host directive's `size`, which `Meta<Component>` doesn't see.
`sizeArgType(sizes)` ([`arg-types.ts`](../../helpers/arg-types.ts))
offers `inherit` (`undefined`), then component's supported sizes; `inherit`
takes size from Size toolbar or nearest size provider, else `XL`. Each
story passes own list, because not every component supports every size.
Story file of host-directive component adds `SizeArg`,
`sizeArgType(<supported sizes>)` and same list in `parameters.sizes`;
story file of component with own `size` input doesn't
([Story recipes → Args and argTypes](../../README.md#args-and-argtypes)).
`ndwu-button.stories.ts` is example to follow (`sizes: SIZES`).

### Modals

[`modal-opener.component.ts`](../../helpers/modal-opener.component.ts)
is `sb-modal-opener`: `ndwu-button` that calls story's `open` function
with `{modal, injector, viewContainerRef, template}` and emits
`afterClosed$` result as `closed`.

- Component, because component can inject `NdwuModalService`, its own
  element injector and `ViewContainerRef` for `openTemplate`. Its
  element injector sits inside `sb-size-provider`, so passing it as
  `config.injector` lets Size toolbar reach modal.
- `open` is function, because one function covers every call form:
  `alert`, `confirm`, `openDialog`, `openDrawer`, `openTemplate` and
  follow-up calls on ref.
- When destroyed, closes modals it opened, so remounted story doesn't
  leave modal whose injector belongs to destroyed view.

Stories use it through `withModalOpener` and
`modalOpener(label, open, template?)` from
[`story-modal.ts`](../../helpers/story-modal.ts). Dialog stories
([`ndwu-dialog-container.stories.ts`](../../../src/lib/core/components/modal/dialog/ndwu-dialog-container.stories.ts))
spread `injector` into config: `openDialogWith` (for `openDialog`) and
`openTemplateWith` (for `openTemplate`) build `open` function from
config and add `injector` to it; loading, async and `DialogOverDrawer`
stories add it inline. Drawer stories do same with `openDrawerWith` and
`openTemplateDrawerWith`. `WithForm` and `OpenedForAccessibility`
declare `sizes: FIELD_SIZES` (L, XL, XXL); `sb-modal-form` sets no
`size` on its form container, so size from `config.injector` applies.

Some dialog stories open modal without opener's injector, or modal
not returned by opener's `open`:

- `CustomInjector` opens same content with and without
  `config.injector`; without it, content can't resolve provider from
  story's `providers` and shows that dialog uses root injector;
- in `NestedDialogs` content passes own `Injector` as
  `config.injector` of child dialog;
- `DialogOverDrawer` puts opener's injector into drawer config and into
  dialog that drawer footer button opens on top.

Opener closes only modal its `open` returns, so `sb-modal-nested` closes
its child dialog when `sb-modal-nested` is destroyed, and `DialogOverDrawer`
returns `close` that closes dialog and drawer.

How to write modal story:
[Story recipes → Dialogs and drawers](../../README.md#dialogs-and-drawers).

## Consequences

Possible future direction: derive `parameters.sizes` from size arg, e.g.
`withSize` reading `argTypes.size.options`, so host-directive component
lists its sizes once.

### Pros:

- Stories get size as app does: through same token
  `ndwu-form-container` provides; content of dialog, drawer and template
  modals follows Size toolbar too.
- On story's own page, switch between two supported sizes updates
  running story without remount.
- `component default` shows component's own default; on story that lists
  its sizes, unsupported size gets note on canvas.
- `size` on component still wins, so page can keep toolbar off with
  explicit `size`: home page and registry pages do.

### Cons:

- Unsupported sizes stay in toolbar (reader sees note, not missing item),
  and host-directive component lists sizes twice:
  in `sizeArgType(...)` and in `parameters.sizes`.
- Story without `parameters.sizes` counts as supporting every size, so
  `ndwu-tabs` or `ndwu-spokes-loader` story changes nothing on switch and
  shows no note, nor does host-directive story that leaves list out;
  `sizes: []` would show note.
- Size toolbar reaches modal only through `config.injector`, which every
  `open` must set; `alert()` and `confirm()` configs have no `injector`,
  so their buttons keep default size.
- Opener closes only modal its `open` returns: story that opens second
  modal (`sb-modal-nested`, `DialogOverDrawer`) must close it itself, or
  remount leaves that modal open.
- Any Size switch that changes template, and every switch on docs page,
  remounts story, and `sb-modal-opener` closes its open modals.
- No-remount switch depends on Angular renderer remounting on template
  change, not on prop change; re-check after upgrade such as move to
  `@storybook/angular-vite` ([README → Build](../../README.md#build)).
