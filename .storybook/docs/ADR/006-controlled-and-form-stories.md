# 006 Controlled inputs and form stories

- Status: Accepted
- Date: 2026-11-09
- Relevant PR(s): https://github.com/kndx-labs/ndw-ui-kit/pull/71 https://github.com/kndx-labs/ndw-ui-kit/pull/72 https://github.com/kndx-labs/ndw-ui-kit/pull/73 https://github.com/kndx-labs/ndw-ui-kit/pull/99

## Context and Problem Statement

A controlled component takes its value through an input and reports a
new value through a `<name>Change` output (`checked` / `checkedChange`,
`value` / `valueChange`). Without a write-back, a user change updates the
native element while the arg and the Controls panel keep the old value.
A component that keeps no value of its own (`Widgets/Schedule Editor`
renders only the bound `value`) loses the change itself: a drag
disappears unless `valueChange` is written back.

Storybook adds constraints:

- "Show code" leaves decorators out (`docs.source.excludeDecorators` in
  [`preview.ts`](../../preview.ts)) and calls `render` again outside the
  hooks context, where `useArgs` throws. Storybook's Angular source
  decorator and the kit's
  [`withLiveSource`](../../decorators/with-live-source.decorator.ts)
  both do it after every render;
- on the story's own page Storybook updates the props without a remount
  while the template string stays the same; a template change remounts
  the story;
- Storybook's Angular docs renderer remounts the story on every args
  update, so on the docs page a focused control would lose focus, e.g.
  while arrow keys move through a radio group (PR #71);
- a toolbar change that adds or removes a wrapper decorator (Size to or
  from `component default`, Locale to or from `no localization`) changes
  the template and remounts the story;
- `argsSourceTransform`
  ([`args-to-source.ts`](../../helpers/args-to-source.ts)) rewrites every
  `[name]="name"` binding and `{{ name }}` interpolation from `args[name]`
  and drops it when that value is not a string, number or boolean: a
  prop that is not an arg vanishes from "Show code", and a prop named
  like an arg shows the arg's value;
- `ReactiveFormsModule` adds `novalidate` to every `<form>` without
  `ngNoForm` or `ngNativeValidate`, so the browser no longer blocks a
  submit with an empty `required` field.

A `*-field` is a `ControlValueAccessor` wrapper: it takes its value, its
disabled state and its errors from a form control. Before PR #72
Storybook had no pattern for `*-field` form controls. `render` runs again
on every arg change and the docs page remounts the story, so a control
created in `render` would lose the typed value; a whole-form story
(`Examples/User Profile Form`, PR #99) would lose the values of all its
fields. A field shows a validation error once its control is touched or
dirty, and a blur marks the control touched. A validator without an
`errorLabel` shows a kit key such as `ndwu.validation.required`, which
only the Locale toolbar translates: under `no localization` the key
itself shows. A `*-field` over a core component takes the core
component's inputs, which the core page already documents (PR #72).

A native form story should show what `name`, `value` and `required` send,
but a native submit would navigate the preview iframe away.

Problem: keep the args, the Controls panel and the rendered story in sync
for controlled inputs, and bind form fields as an app does, within these
constraints.

## Considered Options

1. **No write-back, plain args.** Rejected: a user change updates the
   native element, but the arg and the Controls panel keep the old value.
2. **`useArgs` inside `render`.** Rejected: "Show code" calls `render`
   outside the hooks context, where `useArgs` throws.
3. **A controlled `Default` on the docs page as well as on its own
   page.** Rejected: the Angular docs renderer remounts the story on every
   args update, so the focused control loses focus.
4. **Create the `FormControl` in `render`.** Rejected: `render` runs again
   on every arg change and the docs page remounts the story, so the typed
   value would be lost.
5. **A module-level `FormControl` constant per fixed story.** Not taken;
   the PRs don't weigh it. It would keep the typed value like the chosen
   `Map` and needs no hand-written key, but the meta `render` runs for
   every story without its own `render` and still needs one control per
   story id.
6. **Bind `[formControl]="formControl"`.** Rejected: `formControl` would
   be a prop, not an arg, so `argsSourceTransform` would drop the binding
   from "Show code".
7. **Apply `touched` on every render.** Rejected: the setter would mark the
   control untouched again, so an error the user caused by blurring would
   disappear when another arg changes.
8. **One call that gets the control and sets its state** (PR #72's
   `storyFormControl(key, {value, validators, disabled, touched})`).
   Replaced in PR #73 by `getStoryFormControl` and
   `setStoryFormControlState`: a story without `disabled` / `touched` args
   now calls only the getter.
9. **`withFormControl` on the meta of a file with a native-form story
   that relies on native `required` validation.** Rejected: the
   `novalidate` that `ReactiveFormsModule` adds lets that form submit with
   an empty `required` field.
10. **`ngNativeValidate` on every native `<form>`.** Not taken; the PRs
    don't weigh it. It would keep native validation under
    `ReactiveFormsModule`, so `withFormControl` could go on every meta,
    but every native form template, and so its "Show code", would carry
    `ngNativeValidate`, which an app without Angular forms doesn't need.
11. **Let the native submit run.** Rejected: it would navigate the preview
    iframe away.
12. **`withControlledArgs` decorator, uncontrolled on the docs page; a
    `FormControl` from a module-level `Map` for every `*-field` story;
    native form helpers for native form stories.** Chosen.

## Decision Outcome

PR #71 added `withControlledArgs` and the native form helpers with the
Checkbox, Radio and Toggle pages. PR #72 added the form control helper
with the textarea and text field pages. PR #73 split it into a getter and
a state setter and added the Schedule Editor patterns. PR #99 added
`getStoryFormGroup` for whole-form stories.

### Controlled inputs

[`story-controlled.ts`](../../helpers/story-controlled.ts) exports
`withControlledArgs(output, toArgs)`, a story decorator. `output` accepts
only function-valued args whose key ends in `Change`. On the docs page
(`viewMode === 'docs'`) it returns the story unchanged, so docs stories
stay uncontrolled. Otherwise it calls `useArgs` and passes the story args
with the output wrapped: the wrapper calls the original arg, which logs
the action, and then `updateArgs(toArgs(value))`.

`Default` gets
`decorators: [withControlledArgs('<name>Change', (value) => ({...}))]`;
fixed stories (stories with Controls disabled) stay uncontrolled
literals. On the checkbox a click also clears `indeterminate`:
`withControlledArgs('checkedChange', (checked) => ({checked, indeterminate: false}))`
([`ndwu-checkbox.stories.ts`](../../../src/lib/core/components/checkbox/ndwu-checkbox.stories.ts)).
`toArgs` returns only keys that are in `meta.args` and never `undefined`:
`argsToTemplate` binds only the args that are not `undefined`, so a new
key or an `undefined` value adds or drops a binding, which changes the
template and remounts the story.

PR #73: `Widgets/Schedule Editor` keeps no value of its own, so a drag
stays only when `valueChange` is written back. Besides
`withControlledArgs` in `Default`, the `render` of `Default` and of every
fixed story that takes drags keeps the value in a `signal`, so a drag
stays on the docs page too (in `Default` until a control changes). A
source transform puts the literal value back into "Show code"
([`ndwu-schedule-editor.stories.ts`](../../../src/lib/widgets/schedule-editor/ndwu-schedule-editor.stories.ts)).

A story that shows wiring between components (`Core/Checkbox`
`Indeterminate`, parent and children wired with signals) may keep state
in `props` as signals. A signal's name must not match any arg, so
`argsSourceTransform` leaves its bindings alone.

### Native form stories

[`story-form.ts`](../../helpers/story-form.ts), from PR #71:

- `submitArgType`, an `eventArgType('submit', ...)`;
- `submitProps(args)`: calls `preventDefault()` and passes
  `[...new FormData(form)]` to the `submit` action, so the Actions panel
  shows `[name, value]` pairs;
- `nativeFormTemplate(fields)`: `<form (submit)="submit($event)">` with
  the fields and a submit `ndwu-button`;
- `withNativeForm`: `withStackLayout` and a `moduleMetadata` import of
  `NdwuButtonComponent`, spread as `decorators: [...withNativeForm]`.
  `.sb-stack` stacks a direct `<form>` child.

Native `required` validation still runs. The `submit` prop name, the
button and its import live in one file. Users: the `NativeForm` stories of
Checkbox, Radio and Toggle (PR #71) and of Input Field, which adds a reset
button (PR #72); `Examples/User Profile Form` `Autofill` uses
`submitArgType` and `submitProps` (PR #99).

### Form control for every `*-field`

[`story-form-control.ts`](../../helpers/story-form-control.ts), added in
PR #72 and split in PR #73:

- `getStoryFormControl(key, {value, validators})` returns one
  `FormControl` per key from a module-level `Map`, created on the first
  call. In the meta `render` the key is the story id
  (`render: (args, {id}) => ...`); a fixed story uses a literal
  `'<component>-<story-kebab>[-<part>]'`, e.g.
  `'input-field-states-error'`; a `<part>` built from a constant keeps
  the constant's value, e.g. `'input-field-sizes-XL'`. With several
  fields in one story, the props are named `<part>Control`
  (`errorControl`, `xlControl`).
- `getStoryFormGroup(key, create)` (PR #99) returns one `FormGroup` per
  key from a second module-level `Map`, built by `create` on the first
  call, so a whole form keeps its typed values across re-renders, docs
  remounts and toolbar changes (`Examples/User Profile Form`).
- `setStoryFormControlState(control, {disabled, touched})` calls
  `disable()` / `enable()` and `markAsTouched()` / `markAsUntouched()` +
  `markAsPristine()` only when the value differs from the last call for
  that control.
- In `Default` of a `*-field` the args `disabled` and `touched`
  (`formControlArgTypes`, category `form control`;
  `DEFAULT_FORM_CONTROL_ARGS`) go to `setStoryFormControlState` and stay
  out of the template through
  `argsToTemplate(args, {exclude: FORM_CONTROL_ARGS})`.
- The template binds `[formControl]="control"`.
- `withFormControl` imports `ReactiveFormsModule`. It goes on the meta
  when no native-form story in the file relies on native `required`
  validation
  ([`ndwu-textarea-field.stories.ts`](../../../src/lib/form-field/components/textarea-field/ndwu-textarea-field.stories.ts);
  `Examples/User Profile Form`, whose `Autofill` native form has no
  `required` field), else on each story that needs it
  ([`ndwu-input-field.stories.ts`](../../../src/lib/form-field/components/input-field/ndwu-input-field.stories.ts)).
- A `*-field` story binds no `FormControl` only when it shows another
  binding on purpose, such as `ngModel` (`Form Field/Input Field`
  `NgModel`).
- Validators get an English `errorLabel`, except in stories that show the
  kit's default error keys, such as `ndwu.validation.required`, through
  the Locale toolbar (`Form Field/Input Field` `DefaultErrorLabels`).

File shape:

- a `*-field` over a core component (`ndwu-textarea-field`) gets a short
  file: meta `parameters.controls.include` and
  `parameters.docs.controls.include` (one shared const; the docs Controls
  table reads only the second) limited to the wrapper's own inputs and
  `disabled` / `touched`, plus stories for an error after touched and for
  disabled through the control; its description links the core page
  (PR #72);
- a `*-field` without a core component (`ndwu-input-field`) gets full
  stories (PR #72);
- a `*-field` over a widget that adds no inputs
  (`ndwu-schedule-editor-field`) gets the widget's inputs as controls and,
  when the control's disabled and error states have no visible effect,
  leaves out `disabled` / `touched` and the error and disabled stories
  (PR #73).

How to write these stories:
[Story recipes → Controlled inputs](../../README.md#controlled-inputs),
[Form stories](../../README.md#form-stories) and
[Wiring between components](../../README.md#wiring-between-components).

## Consequences

### Pros:

- On a story's own page a click or typing writes the value back into the
  args, and the Controls panel stays in sync without a remount.
- On the docs page the focused control keeps focus.
- "Show code" keeps working: no hooks in `render`, and decorators are
  left out.
- A typed value survives arg changes and the docs-page remount; a whole
  form's values survive a toolbar change.
- Fields are bound as an app binds them: the control sets the value, the
  disabled state and the validity.
- An error the user caused by blurring stays when another arg changes.
- A story without `disabled` / `touched` args calls only
  `getStoryFormControl`; it needs no state setter.
- "Show code" shows `[formControl]="control"`.
- Native form stories show what `name` / `value` / `required` send, keep
  native validation and don't navigate the iframe away.
- Shared helpers keep the story files of later components short (PR #71).

### Cons:

- On the docs page `Default` is uncontrolled: a click there doesn't update
  the Controls panel. On the Schedule Editor docs page a drag stays only
  until a control changes.
- `toArgs` must return only `meta.args` keys and never `undefined`, or the
  story remounts.
- The `toArgs` rule and the uncontrolled docs page rest on how Storybook's
  Angular renderer remounts a story today. After a Storybook or renderer
  upgrade, such as the planned move to `@storybook/angular-vite`, they
  need checking again.
- A `*-field` story syncs one way: the value and the touched state the
  user causes don't show in Controls. A blurred field is touched while
  the `touched` arg stays `false`, and setting it to `true` then changes
  nothing.
- "Reset controls" resets the args but not the control: the typed value
  stays until the page reloads.
- The module-level control `Map` survives hot module replacement (HMR):
  reload the page after changing a control's initial value or
  validators.
- `withFormControl` can't go on the meta of a file with a native-form
  story that relies on native `required` validation.
- Fixed stories need literal form control keys written by hand.
- Signal state in wiring stories must not share a name with any arg.
