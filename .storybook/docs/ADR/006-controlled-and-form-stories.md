# 006 Controlled inputs and form stories

- Status: Accepted
- Date: 2026-11-09

## Context and Problem Statement

Controlled component takes value through input, reports new value
through `<name>Change` output, so story must write new value back into
its args. Without write-back, arg and Controls panel keep old value, and
component that keeps no value of its own loses even visible change.

Storybook adds constraints: "Show code" calls `render` outside hooks
context, docs page remounts story on every update, template change
remounts story, `argsSourceTransform` rewrites or drops bindings, and
`ReactiveFormsModule` turns off native `required` validation. `*-field`
stories had no pattern for form controls, and native form submit would
navigate preview iframe away.

Problem: keep args, Controls panel and rendered story in sync for
controlled inputs, and bind form fields as app does.

## Considered Options

Decision answers three questions: how controlled input writes value back,
where `*-field` story gets its form control, how native form story works.

How a controlled input writes its value back:

1. **No write-back, plain args.** Rejected: arg and Controls panel keep
   old value.
2. **`useArgs` inside `render`.** Rejected: throws when "Show code"
   calls `render`.
3. **A controlled `Default` on the docs page as well as on its own
   page.** Rejected: docs remount makes focused element lose focus.

Where a `*-field` story gets its form control:

4. **Create the `FormControl` in `render`.** Rejected: re-render and
   docs remount lose typed value.
5. **Bind `[formControl]="formControl"`.** Rejected: "Show code" drops
   binding of prop that is not arg.
6. **Apply `touched` on every render.** Rejected: blur error disappears
   when another arg changes.
7. **One call that gets the control and sets its state**. Replaced later
   by `getStoryFormControl` and `setStoryFormControlState`: story without
   `disabled` / `touched` args now calls only getter.

How a native form story works:

8. **`withFormControl` on the meta of a file with a native form story
   that relies on native `required` validation.** Rejected: form then
   submits with empty `required` field.
9. **Let the native submit run.** Rejected: navigates preview iframe
   away.

The chosen option:

10. **`withControlledArgs` with an uncontrolled docs page, a `FormControl`
    from a module-level `Map` and native form helpers.** Accepted: keeps
    focus, typed values and native validation, "Show code" works.

## Decision Outcome

Option 10 was chosen.

### Controlled inputs

`Default` writes value back through `withControlledArgs` decorator,
which leaves docs page uncontrolled; fixed stories (Controls disabled)
stay uncontrolled. Component that keeps no value of its own also keeps
value in `signal` in `render`, so change stays on docs page too.

### Native form stories

Native form stories use shared helpers that show submitted values in
Actions panel instead of submitting.

### Form control for every `*-field`

`*-field` story binds `[formControl]="control"` to control from
module-level `Map`. How to write these stories:
[Story recipes → Controlled inputs](../../README.md#controlled-inputs),
[Form stories](../../README.md#form-stories) and
[Wiring between components](../../README.md#wiring-between-components).

## Consequences

### Pros:

- On story's own page, input writes value back into args without
  remount; on docs page, focused element keeps focus.
- "Show code" keeps working and shows `[formControl]="control"`.
- Typed values survive arg changes, docs remounts and toolbar changes;
  blur error survives arg change.
- Fields bound as app binds them: form control sets value, disabled
  state and validity.
- Native form stories show what fields send, keep native validation and
  stay in iframe.
- Shared helpers keep story files of later components short.

### Cons:

- On docs page `Default` is uncontrolled: click there doesn't update
  Controls panel, and component without own value keeps change only
  until value in Controls panel changes.
- `toArgs` must return only `meta.args` keys, never `undefined`, or
  story remounts; this rule and uncontrolled docs page rely on current
  Angular renderer, so re-check them after Storybook upgrade.
- `*-field` story syncs one way: blur doesn't set `touched` arg, and
  "Reset controls" leaves typed value until page reloads.
- Module-level `Map` survives HMR, so reload page after changing
  control's initial value or validators; every fixed story needs form
  control key written by hand.
- `withFormControl` can't go on meta of file whose native form story
  relies on native `required` validation.
- Wiring story must not bind props in form that `argsToTemplate` writes:
  `argsSourceTransform` rewrites or drops them.
