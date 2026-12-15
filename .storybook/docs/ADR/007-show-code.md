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
  `emitTransformCode`, that is, sends it to the source block and the
  Code panel, only when the text differs from the one it emitted last;
  a story without its own template gets one computed from the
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
the Router URL wrapper, the `sb-modal-opener` button that opens the
story's modal (a modal opens from code, not from a template), and demo
components for wiring that a story template can't hold (handlers, state).

Besides `Default`, a component page has fixed stories: stories with
Controls disabled, each showing one aspect of the component.

The Storybook MCP server (`@storybook/addon-mcp`; MCP, the Model
Context Protocol, lets AI agents call tools) serves a component manifest,
`/manifests/components.json`, built by the local `angular-manifest`
preset ([its README](../../addons/angular-manifest/README.md)). The
preset builds story snippets for AI agents from the same story files;
they should match "Show code".

Problem: make every story's snippet the markup (or, for a modal, the
service call) an app developer can paste, with the current values, without
story-only wrappers, and keep it in sync with the controls.

## Considered Options

The rejected options fall into four groups.

Where the snippet text comes from:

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

How fixed stories build their template:

4. **Fixed stories with `@for` over story props or inline styles in the
   template.** Rejected: "Show code" would show the `@for` and the inline
   styles as written, not the markup an app writes.

How the snippet follows the controls:

5. **Storybook's own emission only.** Rejected: it emits only when the
   template text changes, so the Code panel stays stale after a control
   change that adds or removes no binding.
6. **`withArgsSource`**: a decorator that called `emitTransformCode`
   after every render, only for stories whose transform was
   `argsSourceTransform`, so it skipped `Widgets/Schedule Editor`, which
   wraps the transform in its own function. Replaced in PR #92 by
   `withLiveSource`, which doesn't look at the transform at all: it skips
   only stories without their own template, with a static
   `code` or with `type: 'code'`.

Modal and demo stories:

7. **The `sb-modal-opener` template as the modal snippet**, which is
   what Storybook would print: the story template is `modalOpener(...)`.
   Rejected: the modal API is the service call.
8. **"Show code" of a demo component's host element**
   (`<sb-tooltip-strip>`). Rejected: it would show nothing useful; the
   template file shows the bindings an app needs.

The chosen option:

9. **`argsSourceTransform`, decorators left out, literal fixed stories,
   `withLiveSource`, the service call for modals and demo `.html` files
   through `?raw`.** Accepted: together they give the markup or service
   call an app pastes, with the current values, without story-only
   wrappers, and in sync with the controls.

## Decision Outcome

Option 9 was chosen. "Show code" gives markup you can paste as is, e.g.
`<button ndwu-button variant="primary" label="Button"></button>`. Six
parts make this work:

- [Transform](#transform): `argsSourceTransform` writes the current arg
  values into the template;
- [Decorators left out](#decorators-left-out): what only a story needs
  lives in decorators, and "Show code" leaves decorators out;
- [Fixed stories](#fixed-stories): literal templates, built in
  TypeScript from typed data;
- [Live snippet](#live-snippet): `withLiveSource` emits the
  snippet after every render;
- [Modal stories](#modal-stories): the snippet is the service call;
- [Templates from `.html` files](#templates-from-html-files): the
  `.html` file of a demo is also its snippet.

How to write stories for "Show code":
[Story recipes → "Show code"](../../README.md#show-code) and
[Descriptions](../../README.md#descriptions).

### Transform

A story file with controls sets `parameters.docs.source.transform` on
its meta to `argsSourceTransform`
([`args-to-source.ts`](../../helpers/args-to-source.ts)) or to a
function that wraps it, as `Widgets/Schedule Editor` does; a story can
set its own. `Table/Table` sets none: its template binds the prop
`devices`, not an arg. `ndwu-button.stories.ts` is the example to
follow. `preview.ts` sets no default transform.

The transform rewrites the template with three regular expressions:

- `[name]="name"` and `[name]="this['name']"` become a literal attribute
  from `args[name]`;
- event bindings `(name)="name($event)"` are dropped;
- `{{ name }}` is filled with `args[name]` when it is a string or a
  number, else it becomes empty.

Values of a property binding:

- a string gives `name="value"`, with `"` escaped as `&quot;`;
  `''` gives no attribute;
- `true` and numbers give `[name]="true"` / `[name]="42"`;
- `false` gives `[name]="false"` only when the initial arg is `true`
  (`[resizable]="false"`). The transform assumes that the initial arg
  equals the input default: a `false` that repeats the default adds
  noise, one that turns off a `true` default must stay. In Storybook the
  initial arg comes from the meta and story args; the manifest takes the
  meta args only;
- any other value drops the binding.

A binding that doesn't repeat the arg name stays as written
(`[formControl]="control"`, `[adaptiveSize]="sizeFlags"`), which shows
the app pattern. So a story that binds its own props, such as a form
control or signals that wire components, must not write them as
`argsToTemplate` does (`[name]="name"`, `(name)="name($event)"`) or as
`{{ name }}`: the transform rewrites or drops such a binding even when
`name` is not an arg. Recipes: [Form stories](../../README.md#form-stories),
[Wiring between components](../../README.md#wiring-between-components).

### Decorators left out

`preview.ts` sets `docs.source.excludeDecorators: true`. Everything a
story needs around the component and an app doesn't lives in decorators:

- [`story-layout.ts`](../../helpers/story-layout.ts): `withRowLayout`,
  `withStackLayout`, `withNarrowLayout`, `withBoxLayout`,
  `withResizableLayout`, `withFormLayout` and `withValueOutput`, built on
  the `.sb-*` classes in `styles.scss`;
- `withRouter` ([`story-router.ts`](../../helpers/story-router.ts)),
  which wraps the story in `sb-router-url`;
- `withNativeForm` ([`story-form.ts`](../../helpers/story-form.ts)): the
  stack layout and the `ndwu-button` import of native form stories.

### Fixed stories

A fixed story builds a literal template from typed data in TypeScript
(`VARIANTS.map(...)`), without `@for` over props and
without inline styles. Helpers:

- [`story-template.ts`](../../helpers/story-template.ts): `lines` joins
  templates one element per line, `group` wraps them in a `<div>` row,
  `dedent` removes the common indentation of a multiline template literal;
- [`story-literal.ts`](../../helpers/story-literal.ts):
  `literal`, `arrayLiteral` and `indent` print story data as TypeScript
  literals for templates and "Show code".

Literal ids in fixed stories follow `<component>-<story-kebab>-<part>`,
because all stories render on one docs page
([Story recipes → "Show code"](../../README.md#show-code)). Form control
keys use the same pattern with an optional `<part>`
(`'input-field-states-error'`): `getStoryFormControl` keeps one control
per key, so each story needs its own
([Story recipes → Form stories](../../README.md#form-stories)).

### Live snippet

The `withLiveSource` decorator
([`with-live-source.decorator.ts`](../../decorators/with-live-source.decorator.ts))
makes "Show code" follow every control change, also one that changes
only a value. It follows Storybook's `sourceDecorator`, but without the
"only when the text changed" check and without the template computed
from the component: after every render it emits the story template
through `emitTransformCode`.

- With `excludeDecorators` on, as in the kit, it emits the template of
  `context.originalStoryFn(context.args, context)`. This call runs the
  story's `render` again.
- With `excludeDecorators` off it emits its own `story.template`.
  `withLiveSource` is the last decorator in `preview.ts`, so that
  template holds every decorator.
- It skips three kinds of story: one without its own template
  (Storybook's `userDefinedTemplate` is false), one with a static
  `docs.source.code` and one with `type: 'code'`.

### Modal stories

A modal opens from code, so the snippet is the service call
`this.modalService.<method>(...)`, built by
[`story-modal.ts`](../../helpers/story-modal.ts) from the same
config the story opens:

- `Default` of `Core/Modal/Dialog` has its own `transform` that returns
  `modalSource('openDialog', changedConfig(args), ...)`, language `ts`;
  it prints only the fields that differ from `NDWU_DIALOG_CONFIG_DEFAULTS`;
- fixed stories pass their snippet to `modalStoryParameters(code, story)`,
  a static `docs.source.code` in TypeScript. Most build it with
  `modalSource(method, config, content?)` and `modalSources(...)` from the
  config constant the story opens; `TemplateApi`, `LoadingState`,
  `AsyncTitleAndDescription`, `CustomInjector` and `DialogOverDrawer`
  print a longer example built around `objectSource` of the same
  constants; `ConfirmOnClose` and `NestedDialogs` add shortened hand-written
  versions of the demo content components after their `modalSources(...)`;
- `objectSource` prints the config as a TypeScript literal: single
  quotes, one entry per line, `undefined` and `''` left out.

### Templates from `.html` files

The context menu and tooltip strip demos in `.storybook/demos/` load their
template with `templateUrl`. A story that shows one of them imports the
same `.html` with `?raw` and passes it as `docs.source.code`:

- `Popover API/Popover Trigger` `ContextMenu`:
  `context-menu.component.html`;
- `Core/Tooltip` `SharedTooltip` and `FollowCursor`:
  `tooltip-strip.component.html`, with the eslint comment lines stripped
  by a regular expression.

Storybook's webpack loads `?raw` imports as strings, so one HTML file
serves both `templateUrl` and "Show code". `typings.d.ts` declares
`*.html?raw`. `Core/Form Container` imports its story template with
`?raw` too and uses it as the `render` template, so its snippet
goes through the transform.

### Manifest

`snippet.ts` of the `angular-manifest` preset imports the real
`argsSourceTransform`: a story's snippet goes through the story's
`transform`, else the meta's, else `argsSourceTransform`
([the preset's README](../../addons/angular-manifest/README.md)). The
preset doesn't run story code: its static evaluator (`static-eval.ts`)
computes templates from a subset of TypeScript
([supported subset](../../addons/angular-manifest/README.md#supported-subset)).
A story template helper outside that subset leaves the story without a
snippet, so `story-literal.ts` is written in that subset.

Not every kind of "Show code" reaches the manifest:

- stories with an `argsToTemplate` or a literal `render` template go
  through the same transform as in "Show code";
- the `.html` templates don't: the evaluator can't resolve a `?raw`
  import, so it drops a static `docs.source.code` built from such an
  import and falls back to the story's `render`. `ContextMenu` and the
  tooltip strip stories get the demo host element (`<sb-context-menu />`,
  `<sb-tooltip-strip mode="click" />`), the snippet rejected in
  [Considered Options](#considered-options). `Core/Form Container`
  `Default`, whose meta `render` uses the `?raw` template, gets no snippet;
- modal stories don't reach it: the `Core/Modal/Dialog` and
  `Core/Modal/Drawer` story files have no `meta.component`, and the
  preset skips such a file.

## Consequences

### Pros:

- A snippet built from args has the current values written in and
  follows every control change, a value-only change included.
- No layout, router, form or value-output wrapper ends up in the snippet.
- Modal stories show the app API, the service call, from the config the
  story opens; `Default` prints only the changed fields.
- One `.html` file serves the context menu or tooltip strip
  demo and its "Show code".
- AI agents get snippets built with the same transform as "Show code"
  for stories with a `render` template.

### Cons:

- The transform is three regular expressions, not a parser: a value that
  is not a string, number or boolean drops the binding silently, and a
  prop named like an arg shows the arg's value. A dropped `''` is wrong
  where the input default is not empty, a dropped `false` where the
  input default is `true` and the initial arg is not.
- `withLiveSource` calls the story's `render` once more after every
  render, outside the hooks context, so `render` must be safe to run
  again and its hooks go into decorators
  ([Story recipes → Controlled inputs](../../README.md#controlled-inputs)).
- `withLiveSource` relies on today's `sourceDecorator` internals
  (`userDefinedTemplate`, `originalStoryFn`, `emitTransformCode`), and
  `?raw` on webpack loading a file as a string: re-check both after a
  Storybook upgrade, such as the planned move to `@storybook/angular-vite`
  ([README → Build](../../README.md#build)).
- Hand-written parts of static modal snippets are not derived from what
  the story opens: their shortened content components already differ
  from the demo files. Literal ids and form control keys in fixed stories
  are hand-written too, so only the naming pattern keeps them unique.
- Not every snippet pastes as is: a binding left as written
  (`[formControl]="control"`) needs the app's own field, a demo `.html`
  snippet lacks its class's handlers and state, and the tooltip strip one
  loops with `@for`; its eslint lines are stripped by a regular expression.
- The manifest and "Show code" differ: the manifest has no usable snippet
  for the `.html` template and modal stories ([Manifest](#manifest)) or
  for a story whose template helper falls outside the static evaluator's
  subset, and it keeps `[name]="false"` where the meta args set `true`
  and the story's own args `false`.
