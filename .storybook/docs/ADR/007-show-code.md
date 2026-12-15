# 007 "Show code" as copyable plain markup

- Status: Accepted
- Date: 2026-11-03

## Context and Problem Statement

"Show code" (source block on docs page and story Code panel,
`docs.codePanel: true` in [`preview.ts`](../../preview.ts)) is what app
developers copy, so it must be plain markup
([CONTRIBUTING.md](../../../CONTRIBUTING.md#writing-stories)).

Storybook's Angular defaults:

- `docs.source.type` is `dynamic`, language `html`;
- its `sourceDecorator` emits story's own template through
  `emitTransformCode`, i.e. sends it to source block and Code panel,
  only when text differs from one emitted last; story without own
  template gets one computed from component;
- with `docs.source.excludeDecorators` on, it emits template of
  `context.originalStoryFn(context.args, context)`, without decorators;
  Storybook leaves flag off;
- static `docs.source.code` wins over emitted snippet
  in docs block and Code panel.

Stories bind args through `argsToTemplate`, which writes
`[variant]="variant"`, `[aria-label]="this['aria-label']"` and
`(click)="click($event)"`. Copied as is, these bindings point at story
props that app doesn't have.

Stories also need parts that app doesn't: layout wrappers and value outputs,
Router URL wrapper, `sb-modal-opener` button that opens story's modal
(modal opens from code, not from template), and demo components for
wiring that story templates can't hold (handlers, state).

Besides `Default`, component page has fixed stories: stories with
Controls disabled, each showing one aspect of component.

Storybook MCP server (`@storybook/addon-mcp`; MCP, Model Context
Protocol, lets AI agents call tools) serves component manifest,
`/manifests/components.json`, built by local `angular-manifest` preset
([its README](../../addons/angular-manifest/README.md)). Preset
builds story snippets for AI agents from same story files;
they should match "Show code".

Problem: make every story's snippet be markup (or, for modal, service call)
app developer can paste, with current values, without story-only
wrappers, and keep it in sync with controls.

## Considered Options

Rejected options fall into four groups.

Where the snippet text comes from:

1. **Storybook's default dynamic source**, bindings as `argsToTemplate`
   writes them. Rejected: snippet holds bindings to story
   props, not current values.
2. **No `render`: the template Storybook computes from the component**,
   which its `sourceDecorator` prints with current values. Rejected:
   that template binds only component's own inputs and outputs, not
   `size` host directive, native DOM events or projected content
   ([Story recipes → Args and argTypes](../../README.md#args-and-argtypes)).
3. **Source with decorators** (`excludeDecorators` off, Storybook's
   default). Rejected: layout wrappers and value output would end
   up in copied snippet.

How fixed stories build their template:

4. **Fixed stories with `@for` over story props or inline styles in the
   template.** Rejected: "Show code" would show `@for` and inline styles
   as written, not markup app writes.

How the snippet follows the controls:

5. **Storybook's own emission only.** Rejected: emits only when template
   text changes, so Code panel stays stale after control change that
   adds or removes no binding.
6. **`withArgsSource`**: decorator that called `emitTransformCode` after
   every render, only for stories whose transform was
   `argsSourceTransform`, so it skipped `Widgets/Schedule Editor`, which
   wraps transform in its own function. Replaced later by
   `withLiveSource`, which ignores transform: it skips only stories
   without own template, with static `code` or with `type: 'code'`.

Modal and demo stories:

7. **The `sb-modal-opener` template as the modal snippet**, which is
   what Storybook would print: story template is `modalOpener(...)`.
   Rejected: modal API is service call.
8. **"Show code" of a demo component's host element**
   (`<sb-tooltip-strip>`). Rejected: would show nothing useful; template
   file shows bindings app needs.

The chosen option:

9. **`argsSourceTransform`, decorators left out, literal fixed stories,
   `withLiveSource`, the service call for modals and demo `.html` files
   through `?raw`.** Accepted: together they give markup or service call
   that app pastes, with current values, without story-only wrappers,
   and in sync with controls.

## Decision Outcome

Option 9 was chosen. "Show code" gives markup to paste as is, e.g.
`<button ndwu-button variant="primary" label="Button"></button>`. Six
parts make this work:

- [Transform](#transform): `argsSourceTransform` writes current
  arg values into template;
- [Decorators left out](#decorators-left-out): story-only parts live in
  decorators, and "Show code" leaves decorators out;
- [Fixed stories](#fixed-stories): literal templates, built in
  TypeScript from typed data;
- [Live snippet](#live-snippet): `withLiveSource` emits
  snippet after every render;
- [Modal stories](#modal-stories): snippet is service call;
- [Templates from `.html` files](#templates-from-html-files): demo's
  `.html` file is also its snippet.

How to write stories for "Show code":
[Story recipes → "Show code"](../../README.md#show-code) and
[Descriptions](../../README.md#descriptions).

### Transform

Story file with controls sets, on its meta,
`parameters.docs.source.transform` to `argsSourceTransform`
([`args-to-source.ts`](../../helpers/args-to-source.ts)) or to function
wrapping it, as `Widgets/Schedule Editor` does.
Story can set its own. `Table/Table` sets none: its template binds
prop `devices`, not arg. `ndwu-button.stories.ts` is example to
follow. `preview.ts` sets no default transform.

Transform rewrites template with three regular expressions:

- `[name]="name"` and `[name]="this['name']"` become
  literal attribute from `args[name]`;
- event bindings `(name)="name($event)"` dropped;
- `{{ name }}` filled with `args[name]` if string or number, else empty.

Values of property binding:

- string gives `name="value"`, `"` escaped as `&quot;`;
  `''` gives no attribute;
- `true` and numbers give `[name]="true"` / `[name]="42"`;
- `false` gives `[name]="false"` only when initial arg is `true`
  (`[resizable]="false"`). Transform assumes initial arg equals input
  default: `false` repeating default adds noise, one turning off `true`
  default must stay. In Storybook initial arg comes from meta and story
  args; manifest takes meta args only;
- any other value drops binding.

Binding not repeating arg name stays as written
(`[formControl]="control"`, `[adaptiveSize]="sizeFlags"`), showing app
pattern. So story that binds its own props, such as form control or
signals that wire components, must not write them as `argsToTemplate` does
(`[name]="name"`, `(name)="name($event)"`) or as `{{ name }}`: transform
rewrites or drops such binding even when `name` is not arg.
Recipes: [Form stories](../../README.md#form-stories),
[Wiring between components](../../README.md#wiring-between-components).

### Decorators left out

`preview.ts` sets `docs.source.excludeDecorators: true`. Everything story
needs around component, but app doesn't, lives in decorators:

- [`story-layout.ts`](../../helpers/story-layout.ts): `withRowLayout`,
  `withStackLayout`, `withNarrowLayout`, `withBoxLayout`,
  `withResizableLayout`, `withFormLayout` and `withValueOutput`, built on
  `.sb-*` classes in `styles.scss`;
- `withRouter` ([`story-router.ts`](../../helpers/story-router.ts)),
  wraps story in `sb-router-url`;
- `withNativeForm` ([`story-form.ts`](../../helpers/story-form.ts)):
  stack layout and `ndwu-button` import of native form stories.

### Fixed stories

Fixed story builds literal template from typed data in TypeScript
(`VARIANTS.map(...)`), no `@for` over props, no inline styles. Helpers:

- [`story-template.ts`](../../helpers/story-template.ts): `lines` joins
  templates one element per line, `group` wraps them in `<div>` row,
  `dedent` removes common indentation of multiline template literal;
- [`story-literal.ts`](../../helpers/story-literal.ts): `literal`,
  `arrayLiteral` and `indent` print story data as TypeScript literals for
  templates and "Show code".

Literal ids in fixed stories follow `<component>-<story-kebab>-<part>`,
since all stories render on one docs page
([Story recipes → "Show code"](../../README.md#show-code)). Form control
keys use same pattern with optional `<part>`
(`'input-field-states-error'`): `getStoryFormControl` keeps one control
per key, so each story needs its own
([Story recipes → Form stories](../../README.md#form-stories)).

### Live snippet

`withLiveSource` decorator makes "Show code" follow every control
change, including one that changes only value
([`with-live-source.decorator.ts`](../../decorators/with-live-source.decorator.ts)).
It follows Storybook's `sourceDecorator`, but without "only when text
changed" check and without template computed from component: after
every render it emits story template through `emitTransformCode`.

- With `excludeDecorators` on, as in kit, it emits template of
  `context.originalStoryFn(context.args, context)`; that call runs
  story's `render` one more time.
- With `excludeDecorators` off it emits its own `story.template`.
  `withLiveSource` is last decorator in `preview.ts`, so that
  template holds every decorator.
- It skips three kinds of story: one without own template
  (Storybook's `userDefinedTemplate` is false), one with static
  `docs.source.code` and one with `type: 'code'`.

### Modal stories

Modal opens from code, so snippet is service call
`this.modalService.<method>(...)`, built from same config that story
opens, by [`story-modal.ts`](../../helpers/story-modal.ts):

- `Default` of `Core/Modal/Dialog` has own `transform` returning
  `modalSource('openDialog', changedConfig(args), ...)`, language `ts`;
  prints only fields differing from `NDWU_DIALOG_CONFIG_DEFAULTS`;
- fixed stories pass their snippet to `modalStoryParameters(code, story)`,
  static `docs.source.code` in TypeScript. Most build it with
  `modalSource(method, config, content?)` and `modalSources(...)` from
  config constant that story opens; `TemplateApi`, `LoadingState`,
  `AsyncTitleAndDescription`, `CustomInjector` and `DialogOverDrawer`
  print longer example built around `objectSource` of same constants;
  `ConfirmOnClose` and `NestedDialogs` add shortened hand-written
  versions of demo content components after their `modalSources(...)`;
- `objectSource` prints config as TypeScript literal: single quotes, one
  entry per line, `undefined` and `''` left out.

### Templates from `.html` files

Context menu and tooltip strip demos in `.storybook/demos/` load their
template with `templateUrl`. Story showing one of them imports same
`.html` with `?raw` and passes it as `docs.source.code`:

- `Popover API/Popover Trigger` `ContextMenu`:
  `context-menu.component.html`;
- `Core/Tooltip` `SharedTooltip` and `FollowCursor`:
  `tooltip-strip.component.html`; regular expression strips eslint
  comment lines from snippet.

Storybook's webpack loads `?raw` imports as strings, so one HTML file
serves both `templateUrl` and "Show code". `typings.d.ts` declares
`*.html?raw`. `Core/Form Container` imports story template with `?raw`
too, uses it as `render` template, so its snippet goes through transform.

### Manifest

`snippet.ts` of `angular-manifest` preset imports real
`argsSourceTransform`: story's snippet goes through story's `transform`,
else meta's, else `argsSourceTransform`
([preset's README](../../addons/angular-manifest/README.md)). Preset
doesn't run story code: its static evaluator (`static-eval.ts`) computes
templates from TypeScript subset
([supported subset](../../addons/angular-manifest/README.md#supported-subset)).
Story template helper outside that subset leaves story without snippet,
so `story-literal.ts` is written in that subset.

Not every kind of "Show code" reaches manifest:

- stories with `argsToTemplate` or literal `render` template go through
  same transform as in "Show code";
- `.html` templates don't: evaluator can't resolve `?raw` import, so it
  drops static `docs.source.code` built from such import and falls back
  to story's `render`. `ContextMenu` and tooltip strip stories get
  demo host element (`<sb-context-menu />`,
  `<sb-tooltip-strip mode="click" />`), snippet rejected in
  [Considered Options](#considered-options). `Core/Form Container`
  `Default`, whose meta `render` uses `?raw` template, gets no snippet;
- modal stories don't reach it: `Core/Modal/Dialog` and `Core/Modal/Drawer`
  story files have no `meta.component`, and preset skips such file.

## Consequences

### Pros:

- Snippet built from args has current values written in and follows
  every control change, value-only change included.
- No layout, router, form or value-output wrapper ends up in snippet.
- Modal stories show app API, service call, from config that story opens;
  `Default` prints only changed fields.
- One `.html` file serves context menu or tooltip strip
  demo and its "Show code".
- AI agents get snippets built with same transform as "Show code" for
  stories with `render` template.

### Cons:

- Transform is three regular expressions, not parser: value that is not
  string, number or boolean drops binding silently, and prop named like
  arg shows arg's value. Dropped `''` is wrong where input default
  is not empty, dropped `false` where input default is `true` and
  initial arg is not.
- `withLiveSource` calls story's `render` once more after every render,
  outside hooks context, so `render` must be safe to run again and its
  hooks go into decorators
  ([Story recipes → Controlled inputs](../../README.md#controlled-inputs)).
- `withLiveSource` relies on today's `sourceDecorator` internals
  (`userDefinedTemplate`, `originalStoryFn`, `emitTransformCode`), and
  `?raw` on webpack loading file as string: re-check both after
  Storybook upgrade, such as planned move to `@storybook/angular-vite`
  ([README → Build](../../README.md#build)).
- Hand-written parts of static modal snippets are not derived from what
  story opens: their shortened content components already differ from
  demo files. Literal ids and form control keys in fixed stories are
  hand-written too, so only naming pattern keeps them unique.
- Not every snippet pastes as is: binding left as written
  (`[formControl]="control"`) needs app's own field, demo `.html` snippet
  lacks its class's handlers and state, and tooltip strip one loops with
  `@for`; its eslint lines are stripped by regular expression.
- Manifest and "Show code" differ: manifest has no usable snippet for
  `.html` template and modal stories ([Manifest](#manifest)) or for
  story whose template helper falls outside static evaluator's subset,
  and it keeps `[name]="false"` where meta args set `true` and
  story's own args `false`.
