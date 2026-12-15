# 006 Controlled inputs and form stories

- Status: Accepted
- Date: 2026-11-09

## Context and Problem Statement

Controlled component takes its value through input, reports new value
through `<name>Change` output (`checked` / `checkedChange`, `value` /
`valueChange`). Story then must write new value back into its args; this
ADR calls that write-back. Without one:

- native element shows user's change, but arg and
  Controls panel keep old value;
- component that keeps no value of its own loses even visible change.
  `Widgets/Schedule Editor` renders only bound `value`, so drag
  disappears unless story writes `valueChange` back.

Besides `Default`, component page has fixed stories: stories with
Controls disabled, each showing one aspect of component.

Storybook adds constraints:

- "Show code", snippet that app developers copy
  ([CONTRIBUTING.md](../../../CONTRIBUTING.md#writing-stories)), leaves
  decorators out (`docs.source.excludeDecorators` in
  [`preview.ts`](../../preview.ts)) and calls `render` again outside
  hooks context, where `useArgs` throws. Storybook's Angular
  source decorator and kit's
  [`withLiveSource`](../../decorators/with-live-source.decorator.ts)
  both call `render` again after every render;
- on story's own page Storybook updates props without remount (remount
  destroys story, renders it again) while template string stays same;
  template change remounts story;
- Storybook's Angular docs renderer remounts story on every update, of
  args or of globals (toolbar switch), so on docs page, focused element
  would lose focus, e.g. while arrow keys move through radio group;
- toolbar change that adds or removes wrapper decorator (Size to or from
  `component default` or unsupported size,
  [`with-size.decorator.ts`](../../decorators/with-size.decorator.ts);
  Locale to or from `no localization`,
  [`with-locale.decorator.ts`](../../decorators/with-locale.decorator.ts))
  changes template, remounts story;
- `argsSourceTransform`
  ([`args-to-source.ts`](../../helpers/args-to-source.ts)) rewrites every
  `[name]="name"` binding and `{{ name }}` interpolation from
  `args[name]`, drops every `(name)="name($event)"` binding:
  prop that is not arg vanishes from "Show code"; prop named like
  arg shows arg's value;
- `ReactiveFormsModule` adds `novalidate` to every `<form>` without
  `ngNoForm` or `ngNativeValidate`, so browser no longer blocks submit
  with empty `required` field.

`*-field` component (`ndwu-input-field`, `ndwu-textarea-field`) is
`ControlValueAccessor` wrapper: takes its value, disabled state and
errors from form control. Storybook had no pattern for form controls of
`*-field` stories. Pattern must fit these facts:

- `render` runs again on every arg change, docs page remounts story.
  Form control created in `render` would lose typed value; whole-form
  story (`Examples/User Profile Form`) would lose values of all its fields;
- field shows validation error once its form control is touched or dirty;
  blur marks form control touched;
- validator without `errorLabel` shows kit key such as
  `ndwu.validation.required`. Only Locale toolbar translates key; under
  `no localization` key itself shows;
- `*-field` that wraps core component takes core component's inputs,
  and core component's page already documents them.

Native form story should show what `name`, `value` and `required` send,
but native submit would navigate preview iframe away.

Problem: within these constraints, keep args, Controls panel and rendered
story in sync for controlled inputs, and bind form fields as app does.

## Considered Options

Decision answers three questions: how controlled input writes value back,
where `*-field` story gets its form control, how native form story works.

How a controlled input writes its value back:

1. **No write-back, plain args.** Rejected: user change updates native
   element, but arg and Controls panel keep old value.
2. **`useArgs` inside `render`.** Rejected: "Show code" calls `render`
   outside hooks context, where `useArgs` throws.
3. **A controlled `Default` on the docs page as well as on its own
   page.** Rejected: Angular docs renderer remounts story on every
   update, so focused element loses focus.

Where a `*-field` story gets its form control:

4. **Create the `FormControl` in `render`.** Rejected: `render`
   runs again on every arg change, docs page remounts story, so typed
   value would be lost.
5. **Bind `[formControl]="formControl"`.** Rejected: `formControl`
   would be prop, not arg, so `argsSourceTransform` would drop
   binding from "Show code".
6. **Apply `touched` on every render.** Rejected: while `touched` arg is
   `false`, every render would mark form control untouched again, so error
   that user caused by blurring would disappear when another arg changes.
7. **One call that gets the control and sets its state** (first
   `storyFormControl(key, {value, validators, disabled, touched})`).
   Replaced later by `getStoryFormControl` and
   `setStoryFormControlState`: story without `disabled` / `touched` args
   now calls only getter.

How a native form story works:

8. **`withFormControl` on the meta of a file with a native form story
   that relies on native `required` validation.** Rejected:
   `novalidate` that `ReactiveFormsModule` adds lets that form submit
   with empty `required` field.
9. **Let the native submit run.** Rejected:
   would navigate preview iframe away.

The chosen option:

10. **`withControlledArgs` with an uncontrolled docs page, a `FormControl`
    from a module-level `Map` and native form helpers.** Accepted:
    `useArgs` stays out of `render`, docs page keeps focus, typed value
    survives re-renders and remounts, and native form keeps its
    validation without leaving iframe.

## Decision Outcome

Option 10 was chosen. Controlled input writes its value back through
decorator, `*-field` story takes its form control from module-level
`Map`, native form stories use shared helpers.

### Controlled inputs

[`story-controlled.ts`](../../helpers/story-controlled.ts) exports
`withControlledArgs(output, toArgs)`, story decorator. `output` accepts
only function-valued args whose key ends in `Change`. On docs page
(`viewMode === 'docs'`) decorator returns story unchanged, so docs
stories stay uncontrolled. Otherwise it calls `useArgs`, passes story
args with output wrapped: wrapper calls original arg (which logs action),
then `updateArgs(toArgs(value))`.

`Default` gets `withControlledArgs('<name>Change', toArgs)` decorator;
fixed stories stay uncontrolled literals. On checkbox, click also clears
`indeterminate`, so its `toArgs` is
`(checked) => ({checked, indeterminate: false})`
([`ndwu-checkbox.stories.ts`](../../../src/lib/core/components/checkbox/ndwu-checkbox.stories.ts)).
`toArgs` returns only keys in `meta.args`, never `undefined`:
`argsToTemplate` binds only args that are not `undefined`, so
new key or `undefined` value adds or drops binding, which changes
template and remounts story.

`Widgets/Schedule Editor` keeps no value of its own, so drag stays only
when `valueChange` is written back. Besides `withControlledArgs` in
`Default`, `render` of `Default` and of every fixed story that takes
drags keeps value in `signal`, so drag stays on docs page too (in
`Default` until value in Controls panel changes). Source transform puts
literal value back into "Show code"
([`ndwu-schedule-editor.stories.ts`](../../../src/lib/widgets/schedule-editor/ndwu-schedule-editor.stories.ts)).

Story that shows wiring between components (`Core/Checkbox`
`Indeterminate`, parent and children wired with signals) may keep state
in `props` as signals. Its bindings must not have form that `argsToTemplate`
writes (`[checked]="checked"`, `(checkedChange)="checkedChange($event)"`):
`argsSourceTransform` rewrites or drops such binding whether or not name
is arg. `[checked]="allChecked()"` and
`(checkedChange)="toggleAll($event)"` stay as written.

### Native form stories

[`story-form.ts`](../../helpers/story-form.ts) exports:

- `submitArgType`: built by `eventArgType('submit', ...)`;
- `submitProps(args)`: calls `preventDefault()`, passes
  `[...new FormData(form)]` to `submit` action, so Actions panel shows
  `[name, value]` pairs;
- `nativeFormTemplate(fields)`: `<form (submit)="submit($event)">` with
  fields and submit `ndwu-button`;
- `withNativeForm`: `withStackLayout` and `moduleMetadata` import of
  `NdwuButtonComponent`, spread as `decorators: [...withNativeForm]`.
  `.sb-stack` stacks direct `<form>` child.

Native `required` validation still runs. `submit` prop name, button and
its import live in one file. Used by: `NativeForm` stories of Checkbox,
Radio and Toggle and of Input Field, which adds reset button;
`Examples/User Profile Form` `Autofill`
uses `submitArgType` and `submitProps`.

### Form control for every `*-field`

[`story-form-control.ts`](../../helpers/story-form-control.ts) exports:

- `getStoryFormControl(key, {value, validators})` returns one
  `FormControl` per key from module-level `Map`, created on first call.
  In meta `render`, key is story id (`render: (args, {id}) => ...`);
  fixed story uses literal `'<component>-<story-kebab>[-<part>]'`, e.g.
  `'input-field-states-error'`; `<part>` built from constant keeps
  constant's value, e.g. `'input-field-sizes-XL'`. With several fields in
  one story, props named `<part>Control` (`errorControl`, `xlControl`).
- `getStoryFormGroup(key, create)` returns one `FormGroup` per key from
  second module-level `Map`, built by `create` on first call, so whole
  form keeps typed values across re-renders, docs remounts and toolbar
  changes (`Examples/User Profile Form`).
- `setStoryFormControlState(control, {disabled, touched})` calls
  `disable()` / `enable()` and `markAsTouched()` /
  `markAsUntouched()` + `markAsPristine()` only when value differs from
  last call for that control.
- `withFormControl`: `moduleMetadata` import of `ReactiveFormsModule`.

Rules for `*-field` story:

- In `Default` of `*-field`, args `disabled` and `touched`
  (`formControlArgTypes`, category `form control`;
  `DEFAULT_FORM_CONTROL_ARGS`) go to `setStoryFormControlState`, stay out
  of template through `argsToTemplate(args, {exclude: FORM_CONTROL_ARGS})`.
- Template binds `[formControl]="control"`.
- `withFormControl` goes on meta when no native form story in file
  relies on native `required` validation
  ([`ndwu-textarea-field.stories.ts`](../../../src/lib/form-field/components/textarea-field/ndwu-textarea-field.stories.ts);
  `Examples/User Profile Form`, whose `Autofill` native form has no
  `required` field), else on each story that needs it
  ([`ndwu-input-field.stories.ts`](../../../src/lib/form-field/components/input-field/ndwu-input-field.stories.ts)).
- `*-field` story binds no `FormControl` only when it shows another
  binding on purpose, such as `ngModel`
  (`Form Field/Input Field` `NgModel`).
- Validators get English `errorLabel`, except in stories that show kit's
  default error keys, such as `ndwu.validation.required`, through Locale
  toolbar (`Form Field/Input Field` `DefaultErrorLabels`).

File shape, by kind of `*-field`:

- one that wraps core component (`ndwu-textarea-field`) gets short file:
  - Controls show only wrapper's own inputs and `disabled` / `touched`.
    Meta sets `parameters.controls.include` and
    `parameters.docs.controls.include` from one shared const; docs
    Controls table reads only second one;
  - two more stories: error after form control is touched, and disabled
    state set through form control;
  - its description links core component's page;
- one without core component (`ndwu-input-field`) gets full stories;
- one that wraps widget and adds no inputs (`ndwu-schedule-editor-field`)
  gets widget's inputs as controls. When form control's disabled and
  error states have no visible effect, its story file leaves out
  `disabled` / `touched` args and error and disabled stories.

How to write these stories:
[Story recipes → Controlled inputs](../../README.md#controlled-inputs),
[Form stories](../../README.md#form-stories) and
[Wiring between components](../../README.md#wiring-between-components).

## Consequences

### Pros:

- On story's own page, click or typing writes value back into args
  without remount; on docs page, focused element keeps focus.
- "Show code" keeps working (no hooks in `render`, decorators
  left out) and shows `[formControl]="control"`.
- Typed value survives arg changes and docs-page remount, whole form
  survives toolbar change, blur error survives arg change.
- Fields bound as app binds them: form control sets value,
  disabled state and validity.
- Native form stories show what `name` / `value` / `required` send, keep
  native validation, don't navigate iframe away.
- Shared helpers keep story files of later components short.

### Cons:

- On docs page `Default` is uncontrolled: click there doesn't
  update Controls panel, and Schedule Editor drag stays only until
  value in Controls panel changes.
- `toArgs` must return only `meta.args` keys, never `undefined`, or
  story remounts. This rule and uncontrolled docs page rely on how
  Angular renderer remounts today: re-check them after Storybook
  upgrade, such as move to `@storybook/angular-vite`
  ([README → Build](../../README.md#build)).
- `*-field` story syncs one way: blurred field is touched while
  `touched` arg stays `false`, and setting it to `true` then changes
  nothing; "Reset controls" leaves typed value until page reloads.
- Module-level control `Map` has two costs: it survives hot module
  replacement (HMR), so reload page after changing control's initial
  value or validators; and every fixed story needs literal form control
  key written by hand.
- `withFormControl` can't go on meta of file with native form story
  that relies on native `required` validation.
- Wiring story must not bind prop in form that `argsToTemplate` writes
  (`[name]="name"`, `(name)="name($event)"`) or show it as
  `{{ name }}`: `argsSourceTransform` rewrites or drops it.
