# 007 "Show code" as copyable plain markup

- Status: Accepted
- Date: 2026-11-03
- Relevant PR(s): https://github.com/kndx-labs/ndw-ui-kit/pull/62 https://github.com/kndx-labs/ndw-ui-kit/pull/66 https://github.com/kndx-labs/ndw-ui-kit/pull/71 https://github.com/kndx-labs/ndw-ui-kit/pull/72 https://github.com/kndx-labs/ndw-ui-kit/pull/75 https://github.com/kndx-labs/ndw-ui-kit/pull/76 https://github.com/kndx-labs/ndw-ui-kit/pull/77 https://github.com/kndx-labs/ndw-ui-kit/pull/92 https://github.com/kndx-labs/ndw-ui-kit/pull/99 https://github.com/kndx-labs/ndw-ui-kit/pull/108 https://github.com/kndx-labs/ndw-ui-kit/pull/112

## Context and Problem Statement

"Show code" (the source block on the docs page and the Code panel of a
story, `docs.codePanel: true` in [`preview.ts`](../../preview.ts)) is what
app developers copy, so it must be plain markup
([CONTRIBUTING.md](../../../CONTRIBUTING.md#writing-stories)).

Storybook's Angular defaults:

- `docs.source.type` is `dynamic`, language `html`;
- its `sourceDecorator` emits the story's own template through
  `emitTransformCode`, only when the text differs from the one it emitted
  last; a story without its own template gets one computed from the
  component;
- with `docs.source.excludeDecorators` on, it emits the template of
  `context.originalStoryFn(context.args, context)`, without decorators;
  Storybook leaves the flag off;
- a static `docs.source.code` wins over the emitted snippet in the docs
  block and the Code panel.

Stories bind args through `argsToTemplate`, which writes
`[variant]="variant"`, `[aria-label]="this['aria-label']"` and
`(click)="click($event)"`. Copied as is, these bindings point at story
props an app doesn't have.

Stories also need parts an app doesn't: layout wrappers and value outputs,
the Router URL wrapper, the `sb-modal-opener` button (a modal opens from
code, not from a template, [ADR 005](005-size-toolbar.md)), and demo
components for wiring that a story template can't hold (handlers, state).

Besides `Default`, a component page has fixed stories: stories with
Controls disabled, each showing one aspect of the component.

The component manifest of the MCP server
([ADR 001](001-angular-manifest-addon.md)) builds story snippets for AI
agents from the same story files; they should match "Show code".

Problem: make every story's snippet the markup (or, for a modal, the
service call) an app developer can paste, with the current values, without
story-only wrappers, and keep it in sync with the controls.

## Considered Options

1. **Storybook's default dynamic source**, with the bindings as
   `argsToTemplate` writes them. Rejected: the snippet holds bindings to
   story props, not the current values.
2. **No `render`: the template Storybook computes from the component**,
   which its `sourceDecorator` prints with the current values. Rejected:
   that template binds only the component's own inputs and outputs, not
   the `size` host directive, native DOM events or projected content
   ([Story recipes → Args and argTypes](../../README.md#args-and-argtypes)).
3. **Source with decorators** (`excludeDecorators` off, Storybook's
   default). Rejected: the layout wrappers and the value output would end
   up in the copied snippet.
4. **Fixed stories with `@for` over story props or inline styles in the
   template.** Rejected: "Show code" would show the `@for` and the inline
   styles as written, not the markup an app writes. No PR records a
   further reason against `@for`.
5. **Storybook's own emission only.** Rejected: it emits only when the
   template text changes, so the Code panel stayed stale after a control
   change that adds or removes no binding (PR #76).
6. **`withArgsSource`** (PR #76): a decorator that called
   `emitTransformCode` after every render, only for stories whose
   transform was `argsSourceTransform`, so it skipped
   `Widgets/Schedule Editor`, which wraps the transform in its own
   function (PR #76). Replaced in PR #92 by `withLiveSource`, which
   doesn't look at the transform at all: it skips only stories without
   their own template, with a static `code` or with `type: 'code'`.
7. **A hand-written static `docs.source.code` for every story.** Not
   weighed in PR #62 as the general approach. The source block and the
   Code panel show a static code as is and `withLiveSource` skips it, so
   it doesn't follow the controls. It is kept only where a template can't
   give the snippet: modal fixed stories and the demo templates (see
   [Modal stories](#modal-stories),
   [Templates from `.html` files](#templates-from-html-files)).
8. **A default `docs.source.transform: argsSourceTransform` in
   `preview.ts`.** Not weighed in PR #62: its `ndwu-button` stories set
   the transform on their meta, the model the other story files follow
   (see [Transform](#transform)).
9. **A template parser instead of regular expressions** (the manifest
   preset already uses `@angular/compiler` for selectors). Not weighed in
   PR #62.
10. **The `sb-modal-opener` template as the modal snippet**, which is
    what Storybook would print: the story template is `modalOpener(...)`.
    Rejected: the modal API is the service call.
11. **"Show code" of a demo component's host element**
    (`<sb-tooltip-strip>`). Rejected: it would show nothing useful; the
    template file shows the bindings an app needs.
12. **`argsSourceTransform`, `excludeDecorators` with layout in
    decorators, literal templates in fixed stories, `withLiveSource`, the
    service call for modals and demo `.html` files imported as strings
    (`?raw`).** Chosen.

## Decision Outcome

PR #62 added `argsSourceTransform`, `withRowLayout` and `withStackLayout`
and set `docs.source.excludeDecorators: true` in `preview.ts`: "Show
code" gives markup you can paste as is, e.g.
`<button ndwu-button variant="primary" label="Button"></button>`. PR #71
made the transform print the aliased ARIA args as plain attributes.
PR #72 kept `[name]="false"` when the arg starts at `true` (see
[Transform](#transform)). PR #76 added `withArgsSource` and the demo
templates through `?raw`. PR #77 added the service-call snippets of modal
stories. PR #92 replaced `withArgsSource` with `withLiveSource` and fed
the transform to the component manifest. PR #108 added
`story-literal.ts`.

How to write stories for "Show code":
[Story recipes → "Show code"](../../README.md#show-code) and
[Descriptions](../../README.md#descriptions).

### Transform

A story file with controls sets
`parameters.docs.source.transform: argsSourceTransform` on its meta
([`args-to-source.ts`](../../helpers/args-to-source.ts)); a story can
set its own. `ndwu-button.stories.ts` is the model. `preview.ts` sets no
default transform.

The transform rewrites the template with three regular expressions:

- `[name]="name"` and `[name]="this['name']"` become a literal attribute
  from `args[name]`;
- event bindings `(name)="name($event)"` are dropped;
- `{{ name }}` is filled with `args[name]` when it is a string or a
  number, else it becomes empty.

Values of a property binding:

- a string gives `name="value"`, with `"` escaped as `&quot;`; `''`
  gives no attribute;
- `true` and numbers give `[name]="true"` / `[name]="42"`;
- `false` gives `[name]="false"` only when the initial arg is `true`
  (`[resizable]="false"`). The transform takes the initial arg for the
  input default: a `false` that repeats the default adds noise, one that
  turns off a `true` default must stay. In Storybook the initial arg
  comes from the meta and story args; the manifest takes the meta args
  only;
- any other value drops the binding.

A binding that doesn't repeat the arg name stays as written
(`[formControl]="control"`, `[adaptiveSize]="sizeFlags"`), which shows
the app pattern. [ADR 006](006-controlled-and-form-stories.md) records
the naming rules this creates for form controls and signals.

### Decorators left out

`preview.ts` sets `docs.source.excludeDecorators: true`. Everything a
story needs around the component and an app doesn't lives in decorators:

- [`story-layout.ts`](../../helpers/story-layout.ts): `withRowLayout`,
  `withStackLayout`, `withNarrowLayout`, `withBoxLayout`,
  `withResizableLayout`, `withFormLayout` and `withValueOutput`, over the
  `.sb-*` classes in `styles.scss`;
- `withRouter` (`story-router.ts`), which wraps the story in
  `sb-router-url`;
- `withNativeForm` ([ADR 006](006-controlled-and-form-stories.md)).

### Fixed stories

A fixed story builds a literal template from typed data in TypeScript
(`VARIANTS.map(...)`), without `@for` over props and without inline
styles. Helpers:

- [`story-template.ts`](../../helpers/story-template.ts) (PR #66; `group`
  moved there in PR #71): `lines` joins templates one element per line,
  `group` wraps them in a `<div>` row, `dedent` removes the common
  indentation of a multiline template literal;
- [`story-literal.ts`](../../helpers/story-literal.ts) (PR #108):
  `literal`, `arrayLiteral` and `indent` print story data as TypeScript
  literals for templates and "Show code"; used by `Core/Tabs`,
  `Widgets/Schedule Editor` and `Charts/Heat Strip`.

Literal ids in fixed stories follow `<component>-<story-kebab>-<part>`,
because all stories render on one docs page
([Story recipes → "Show code"](../../README.md#show-code)); form control
keys follow the rules in
[ADR 006](006-controlled-and-form-stories.md).

### Live snippet

[`with-live-source.decorator.ts`](../../decorators/with-live-source.decorator.ts)
is the last decorator in `preview.ts`, so with `excludeDecorators` off
its `story.template` holds every decorator. After every render it emits
the story template through `emitTransformCode`: with `excludeDecorators`
on, the template of `context.originalStoryFn(context.args, context)`,
which calls the story's `render` again. It skips stories without their
own template (Storybook's `userDefinedTemplate` is false), with a static
`docs.source.code` or with `type: 'code'`. For the stories it doesn't
skip, this is the logic of Storybook's `sourceDecorator` without its
"only when the text changed" check, so a control change that changes
only a value updates the Code panel.

### Modal stories

A modal opens from code, so the snippet is the service call
`this.modalService.<method>(...)`, built by
[`story-modal.ts`](../../helpers/story-modal.ts) from the same config the
story opens:

- `Default` of `Core/Modal/Dialog` has its own `transform` that returns
  `modalSource('openDialog', changedConfig(args), ...)`, language `ts`;
  it prints only the fields that differ from
  `NDWU_DIALOG_CONFIG_DEFAULTS` (PR #77);
- fixed stories pass their snippet to `modalStoryParameters(code, story)`,
  a static `docs.source.code` in TypeScript. Most build it with
  `modalSource(method, config, content?)` and `modalSources(...)` from the
  config constant the story opens; Template API, Loading, Async, Custom
  Injector and Dialog Over Drawer print a longer example built around
  `objectSource` of the same constants; Confirm On Close and Nested
  Dialogs add shortened hand-written versions of the demo content
  components after their `modalSources(...)` (PR #112);
- `objectSource` prints the config as a TypeScript literal: single
  quotes, one entry per line, `undefined` and `''` left out.

The opener and the injector it passes: [ADR 005](005-size-toolbar.md).

### Templates from `.html` files

The context menu and tooltip strip demos in `.storybook/demos/` load their
template with `templateUrl`. A story that shows one of them imports the
same `.html` with `?raw` and passes it as `docs.source.code`:

- `Popover API/Popover Trigger` `ContextMenu`:
  `context-menu.component.html`;
- `Core/Tooltip` `SharedTooltip` and `FollowCursor`:
  `tooltip-strip.component.html`, with the eslint comment lines stripped
  by a regular expression. The strip stories came in PR #75; PR #76
  moved their template into the `.html` file.

Storybook's webpack loads `?raw` imports as strings, so one HTML file
serves both `templateUrl` and "Show code". `typings.d.ts` declares
`*.html?raw` (PR #76). `Core/Form Container` imports its story template
with `?raw` too and uses it as the `render` template, so its snippet goes
through the transform (PR #99).

### Manifest

`snippet.ts` of the `angular-manifest` preset imports the real
`argsSourceTransform`: a story's snippet goes through the story's
`transform`, else the meta's, else `argsSourceTransform`
([the preset's README](../../addons/angular-manifest/README.md)). A story
template helper outside the static evaluator's subset leaves the story
without a snippet ([ADR 001](001-angular-manifest-addon.md)), so
`story-literal.ts` is written in that subset. PR #108 checked that "Show
code" on every docs block of `Charts/Heat Strip` (8 blocks), `Core/Tabs`
and `Widgets/Schedule Editor` shows the same code as the manifest.

Not every kind of "Show code" reaches the manifest:

- stories with an `argsToTemplate` or a literal `render` template go
  through the same transform as in "Show code";
- the `.html` templates don't: the evaluator can't resolve a `?raw`
  import, so it drops a static `docs.source.code` built from one and
  falls back to the story's `render`. `ContextMenu` and the tooltip strip
  stories get the demo host element (`<sb-context-menu />`,
  `<sb-tooltip-strip mode="click" />`), the snippet rejected in
  [Considered Options](#considered-options). `Core/Form Container`
  `Default`, whose meta `render` uses the `?raw` template, gets no
  snippet;
- modal stories don't reach it: the `Core/Modal/Dialog` and
  `Core/Modal/Drawer` story files have no `meta.component`, and the
  preset skips such a file.

## Consequences

### Pros:

- The snippet pastes as is, with the current values written in.
- It follows every control change, a value-only change included (PR #92:
  `Button / Default`; PR #108: `loading` and `noDataLabel` on Heat Strip
  `Default`).
- No layout, router, form or value-output wrapper ends up in the snippet.
- Modal stories show the app API, the service call, from the config the
  story opens; `Default` prints only the changed fields.
- One `.html` file serves the context menu or tooltip strip demo and its
  "Show code".
- AI agents get snippets built with the same transform for stories with
  a `render` template; PR #108 checked that they match (see
  [Manifest](#manifest)).

### Cons:

- The transform is three regular expressions over the template, not a
  parser. Only `[name]="name"` and `[name]="this['name']"` are rewritten;
  a value that is not a string, number or boolean drops the binding
  without a warning; a prop named like an arg shows the arg's value.
  Stories must follow the naming rules of
  [ADR 006](006-controlled-and-form-stories.md).
- `''` drops the attribute and `false` is dropped unless the initial arg
  is `true`. A story whose initial arg differs from the input default
  pastes the wrong value: a dropped `''` or `false` leaves a non-empty or
  `true` default in place. `{{ name }}` of a non-arg or of a value that
  is not a string or number becomes empty.
- Storybook compares with the story's initial args (meta and story), the
  manifest with the meta args only: a story whose own args set `false`
  over a meta `true` drops it in "Show code" and keeps `[name]="false"`
  in the manifest.
- With `excludeDecorators` on, Storybook's `sourceDecorator` and
  `withLiveSource` call `render` again after every render, outside the
  hooks context, so `render` can't use hooks
  ([ADR 006](006-controlled-and-form-stories.md)) and must be safe to run
  again: `getStoryFormControl` returns the same control for a key.
- `withLiveSource` rests on how Storybook's Angular `sourceDecorator`
  works today (`userDefinedTemplate`, `originalStoryFn`,
  `emitTransformCode` from `storybook/preview-api`). After a Storybook
  upgrade, such as the planned move to `@storybook/angular-vite`, it needs
  checking again.
- Stories with a static `docs.source.code` don't follow the controls. The
  hand-written parts of the Template API, Loading and Async modal
  snippets (PR #77) are not derived from what the story opens, nor are
  the hand-written parts of the Custom Injector and Dialog Over Drawer
  snippets (PR #112). The content components in the Confirm On Close,
  Nested Dialogs and Custom Injector snippets are shortened hand-written
  versions of the demo files in `.storybook/demos/` and already differ
  from them (the `Delay close` label, left-out paragraphs).
- Literal ids and form control keys in fixed stories are written by hand.
- Story template helpers are bound to the static evaluator's subset.
- `?raw` relies on the bundler loading the file as a string, and the move
  to Vite changes that bundler; the tooltip strip stories strip the eslint
  lines with a regular expression.
- The manifest has no usable snippet for the `.html` template stories
  (the demo host element, or none for `Core/Form Container` `Default`)
  and none for modal stories (see [Manifest](#manifest)). Whether the
  evaluator should resolve `?raw` or these stories should stay out of the
  manifest is open.
- Each story file with controls must set `transform: argsSourceTransform`
  itself. One that leaves it out shows story bindings in "Show code",
  while the manifest falls back to `argsSourceTransform` and shows the
  values.
