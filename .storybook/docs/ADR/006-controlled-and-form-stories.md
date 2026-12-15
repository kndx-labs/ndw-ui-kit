# 006 Controlled inputs and form stories

- Status: Accepted
- Date: 2026-11-09
- Relevant PR(s): https://github.com/kndx-labs/ndw-ui-kit/pull/71 https://github.com/kndx-labs/ndw-ui-kit/pull/72 https://github.com/kndx-labs/ndw-ui-kit/pull/73 https://github.com/kndx-labs/ndw-ui-kit/pull/99

## Context and Problem Statement

A controlled component takes its value through an input and reports a
new value through a `<name>Change` output (`checked` / `checkedChange`,
`value` / `valueChange`). The story then has to write the new value
back into its args; this ADR calls that a write-back. Without a
write-back:

- the native element shows the user's change, but the arg and the
  Controls panel keep the old value;
- a component that keeps no value of its own loses even the visible
  change. `Widgets/Schedule Editor` renders only the bound `value`, so
  a drag disappears unless the story writes `valueChange` back.

Besides `Default`, a component page has fixed stories: stories with
Controls disabled, each showing one aspect of the component.

Storybook adds constraints:

- "Show code", the snippet app developers copy
  ([CONTRIBUTING.md](../../../CONTRIBUTING.md#writing-stories)), leaves
  decorators out (`docs.source.excludeDecorators` in
  [`preview.ts`](../../preview.ts)) and calls `render` again outside the
  hooks context, where `useArgs` throws. Storybook's Angular source
  decorator and the kit's
  [`withLiveSource`](../../decorators/with-live-source.decorator.ts)
  both call `render` again after every render;
- on the story's own page Storybook updates the props without a remount
  (a remount destroys the story and renders it again) while the template
  string stays the same; a template change remounts the story;
- Storybook's Angular docs renderer remounts the story on every update,
  of args or of globals (a toolbar switch), so on the docs page a
  focused element would lose focus, e.g. while arrow keys move through
  a radio group (PR #71);
- a toolbar change that adds or removes a wrapper decorator (Size to
  or from `component default` or an unsupported size,
  [`with-size.decorator.ts`](../../decorators/with-size.decorator.ts);
  Locale to or from `no localization`,
  [`with-locale.decorator.ts`](../../decorators/with-locale.decorator.ts))
  changes the template and remounts the story;
- `argsSourceTransform`
  ([`args-to-source.ts`](../../helpers/args-to-source.ts)) rewrites every
  `[name]="name"` binding and `{{ name }}` interpolation from
  `args[name]`: a prop that is not an arg vanishes from "Show code",
  and a prop named like an arg shows the arg's value;
- `ReactiveFormsModule` adds `novalidate` to every `<form>` without
  `ngNoForm` or `ngNativeValidate`, so the browser no longer blocks a
  submit with an empty `required` field.

A `*-field` component (`ndwu-input-field`, `ndwu-textarea-field`) is a
`ControlValueAccessor` wrapper: it takes its value, its disabled state
and its errors from a form control. Before PR #72 Storybook had no
pattern for the form controls of `*-field` stories. The pattern has to
fit these facts:

- `render` runs again on every arg change, and the docs page remounts
  the story. A form control created in `render` would lose the typed
  value; a whole-form story (`Examples/User Profile Form`, PR #99)
  would lose the values of all its fields;
- a field shows a validation error once its form control is touched or
  dirty, and a blur marks the form control as touched;
- a validator without an `errorLabel` shows a kit key such as
  `ndwu.validation.required`. Only the Locale toolbar translates the
  key; under `no localization` the key itself shows;
- a `*-field` that wraps a core component takes the core component's
  inputs, and the core component's page already documents them
  (PR #72).

A native form story should show what `name`, `value` and `required` send,
but a native submit would navigate the preview iframe away.

Problem: keep the args, the Controls panel and the rendered story in sync
for controlled inputs, and bind form fields as an app does, within these
constraints.

## Considered Options

The decision answers three questions: how a controlled input writes its
value back, where a `*-field` story gets its form control, and how a
native form story works. The chosen option 12 has one part for each
question. Options marked "Not evaluated" are listed for the record: the
PRs of this ADR did not compare them with the chosen option.

How a controlled input writes its value back:

1. **No write-back, plain args.** Rejected: a user change updates the
   native element, but the arg and the Controls panel keep the old value.
2. **`useArgs` inside `render`.** Rejected: "Show code" calls `render`
   outside the hooks context, where `useArgs` throws.
3. **A controlled `Default` on the docs page as well as on its own
   page.** Rejected: the Angular docs renderer remounts the story on every
   update, so the focused element loses focus.

Where a `*-field` story gets its form control:

4. **Create the `FormControl` in `render`.** Rejected: `render` runs again
   on every arg change and the docs page remounts the story, so the typed
   value would be lost.
5. **A module-level `FormControl` constant per fixed story.** Not
   evaluated in the PRs. It would keep the typed value like the chosen
   `Map` and needs no hand-written key, but the meta `render` runs for
   every story without its own `render` and still needs one control per
   story id.
6. **Bind `[formControl]="formControl"`.** Rejected: `formControl` would
   be a prop, not an arg, so `argsSourceTransform` would drop the binding
   from "Show code".
7. **Apply `touched` on every render.** Rejected: the setter would mark the
   form control untouched again, so an error the user caused by blurring
   would disappear when another arg changes.
8. **One call that gets the control and sets its state** (PR #72's
   `storyFormControl(key, {value, validators, disabled, touched})`).
   Replaced in PR #73 by `getStoryFormControl` and
   `setStoryFormControlState`: a story without `disabled` / `touched` args
   now calls only the getter.

How a native form story works:

9. **`withFormControl` on the meta of a file with a native form story
   that relies on native `required` validation.** Rejected: the
   `novalidate` that `ReactiveFormsModule` adds lets that form submit with
   an empty `required` field.
10. **`ngNativeValidate` on every native `<form>`.** Not evaluated in
    the PRs. It would keep native validation under
    `ReactiveFormsModule`, so `withFormControl` could go on every meta,
    but every native form template, and so its "Show code", would carry
    `ngNativeValidate`, which an app without Angular forms doesn't need.
11. **Let the native submit run.** Rejected: it would navigate the preview
    iframe away.

The chosen option:

12. **Three parts, one for each question.** Chosen.
    - the `withControlledArgs` decorator, with stories left
      uncontrolled on the docs page;
    - a `FormControl` from a module-level `Map` for every `*-field`
      story;
    - native form helpers for native form stories.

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
(`viewMode === 'docs'`) the decorator returns the story unchanged, so
docs stories stay uncontrolled. Otherwise it calls `useArgs` and passes
the story args with the output wrapped: the wrapper calls the original
arg, which logs the action, and then `updateArgs(toArgs(value))`.

`Default` gets
`decorators: [withControlledArgs('<name>Change', (value) => ({...}))]`;
fixed stories stay uncontrolled literals. On the checkbox a click also
clears `indeterminate`:
`withControlledArgs('checkedChange', (checked) => ({checked, indeterminate: false}))`
([`ndwu-checkbox.stories.ts`](../../../src/lib/core/components/checkbox/ndwu-checkbox.stories.ts)).
`toArgs` returns only keys that are in `meta.args` and never `undefined`:
`argsToTemplate` binds only the args that are not `undefined`, so a new
key or an `undefined` value adds or drops a binding, which changes the
template and remounts the story.

PR #73: `Widgets/Schedule Editor` keeps no value of its own, so a drag
stays only when `valueChange` is written back. Besides `withControlledArgs`
in `Default`, the `render` of `Default` and of every fixed story that takes
drags keeps the value in a `signal`, so a drag stays on the docs page too
(in `Default` until a value in the Controls panel changes). A source
transform puts the literal value back into "Show code"
([`ndwu-schedule-editor.stories.ts`](../../../src/lib/widgets/schedule-editor/ndwu-schedule-editor.stories.ts)).

A story that shows wiring between components (`Core/Checkbox`
`Indeterminate`, parent and children wired with signals) may keep state
in `props` as signals. Its bindings must not have the form `argsToTemplate`
writes (`[checked]="checked"`, `(checkedChange)="checkedChange($event)"`):
`argsSourceTransform` rewrites or drops such a binding whether or not the
name is an arg. `[checked]="allChecked()"` and
`(checkedChange)="toggleAll($event)"` stay as written.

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
button and its import live in one file. Used by: the `NativeForm`
stories of Checkbox, Radio and Toggle (PR #71) and of Input Field, which
adds a reset button (PR #72); `Examples/User Profile Form` `Autofill`
uses `submitArgType` and `submitProps` (PR #99).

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
  when no native form story in the file relies on native `required`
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

File shape, by kind of `*-field`:

- one that wraps a core component (`ndwu-textarea-field`) gets a short
  file (PR #72):
  - Controls show only the wrapper's own inputs and `disabled` /
    `touched`. The meta sets `parameters.controls.include` and
    `parameters.docs.controls.include` from one shared const; the docs
    Controls table reads only the second;
  - two more stories: an error after the form control is touched, and
    the disabled state set through the form control;
  - its description links the core component's page;
- one without a core component (`ndwu-input-field`) gets full stories
  (PR #72);
- one that wraps a widget and adds no inputs
  (`ndwu-schedule-editor-field`) gets the widget's inputs as controls.
  When the form control's disabled and error states have no visible
  effect, its story file leaves out `disabled` / `touched` and the
  error and disabled stories (PR #73).

How to write these stories:
[Story recipes → Controlled inputs](../../README.md#controlled-inputs),
[Form stories](../../README.md#form-stories) and
[Wiring between components](../../README.md#wiring-between-components).

## Consequences

### Pros:

- On a story's own page a click or typing writes the value back into the
  args, and the Controls panel stays in sync without a remount.
- On the docs page the focused element keeps focus.
- "Show code" keeps working: no hooks in `render`, and decorators are
  left out.
- A typed value survives arg changes and the docs-page remount; a whole
  form's values survive a toolbar change.
- Fields are bound as an app binds them: the form control sets the
  value, the disabled state and the validity.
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
  until a value in the Controls panel changes.
- `toArgs` must return only `meta.args` keys and never `undefined`, or the
  story remounts.
- The `toArgs` rule and the uncontrolled docs page depend on how
  Storybook's Angular renderer remounts a story today. After a Storybook
  or renderer upgrade, such as the planned move to
  `@storybook/angular-vite` ([README → Build](../../README.md#build)),
  they need checking again.
- A `*-field` story syncs one way: the value and the touched state the
  user causes don't show in Controls. A blurred field is touched while
  the `touched` arg stays `false`, and setting the arg to `true` after
  that changes nothing.
- "Reset controls" resets the args but not the form control: the typed
  value stays until the page reloads.
- The module-level control `Map` survives hot module replacement (HMR):
  reload the page after changing a control's initial value or
  validators.
- `withFormControl` can't go on the meta of a file with a native form
  story that relies on native `required` validation.
- Fixed stories need literal form control keys written by hand.
- A wiring story must not bind a prop in the form `argsToTemplate`
  writes (`[name]="name"`, `(name)="name($event)"`) or show it as
  `{{ name }}`: `argsSourceTransform` rewrites or drops it.
