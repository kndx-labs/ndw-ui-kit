# 007 "Show code" as copyable plain markup

- Status: Accepted
- Date: 2026-11-03

## Context and Problem Statement

"Show code" (source block on docs page and story Code panel) is what app
developers copy, so it must be plain markup
([CONTRIBUTING.md](../../../CONTRIBUTING.md#writing-stories)).

Storybook's Angular default shows story's own template. Stories bind args
through `argsToTemplate` (`[variant]="variant"`), so copied bindings point
at story props app doesn't have. Stories also need parts app doesn't:
layout wrappers, Router wrapper, modal opener button, demo components.
Besides `Default`, component page has fixed stories with Controls
disabled. Own `angular-manifest` implementation builds snippets for AI
agents from same story files; they should match "Show code".

Problem: make every story's snippet be markup (or, for modal, service
call) app developer can paste, with current values, without story-only
wrappers, and keep it in sync with controls.

## Considered Options

Rejected options fall into four groups.

Where the snippet text comes from:

1. **Storybook's default dynamic source**, bindings as `argsToTemplate`
   writes them. Rejected: bindings to story props, not current values.
2. **No `render`: the template Storybook computes from the component**.
   Rejected: misses host directive, native DOM events and projected
   content.
3. **Source with decorators** (`excludeDecorators` off, Storybook's
   default). Rejected: layout wrappers end up in copied snippet.

How fixed stories build their template:

4. **Fixed stories with `@for` over story props or inline styles in the
   template.** Rejected: shown as written, not markup app writes.

How the snippet follows the controls:

5. **Storybook's own emission only.** Rejected: Code panel stays stale
   after control change that changes only value.
6. **`withArgsSource`**: decorator that emitted snippet after every render,
   only for stories with `argsSourceTransform`. Replaced later by
   `withLiveSource`, which ignores transform.

Modal and demo stories:

7. **The `sb-modal-opener` template as the modal snippet.** Rejected:
   modal API is service call.
8. **"Show code" of a demo component's host element**
   (`<sb-tooltip-strip>`). Rejected: would show nothing useful.

The chosen option:

9. **`argsSourceTransform`, decorators left out, literal fixed stories,
   `withLiveSource`, the service call for modals and demo `.html` files
   through `?raw`.** Accepted: together they give pasteable markup with
   current values, without wrappers, in sync with controls.

## Decision Outcome

Option 9 was chosen. "Show code" gives markup to paste as is (example in
[Transform](#transform)). How to write stories for it:
[Story recipes → "Show code"](../../README.md#show-code).

### Transform

Story file with controls sets `argsSourceTransform`
([`args-to-source.ts`](../../helpers/args-to-source.ts)) or function
wrapping it as meta's source transform. It writes current arg values
into template and drops event bindings in `argsToTemplate` form.
Story's own props must not use it, or transform rewrites them as args.

Story template, shown as is without transform:

```html
<button ndwu-button [variant]="variant" [disabled]="disabled" [loading]="loading" [icon]="icon" [label]="label" (click)="click($event)">{{ content }}</button>
```

"Show code" with transform:

```html
<button ndwu-button variant="primary" label="Button"></button>
```

### Decorators left out

`preview.ts` sets `docs.source.excludeDecorators: true`; layout, router,
form and value-output wrappers live in decorators.

### Fixed stories

Fixed story builds literal template from typed data in TypeScript, with
no `@for` over props and no inline styles. Its ids and form control keys
follow naming pattern to stay unique on one docs page.

### Live snippet

`withLiveSource` decorator emits story template after every render, so
"Show code" follows every control change, value-only change included.

### Modal stories

Modal opens from code, so snippet is service call
`this.modalService.<method>(...)`, built from config that story opens.

### Templates from `.html` files

Stories with context menu and tooltip strip demos import demo's `.html`
template with `?raw` as `docs.source.code`, so one file serves demo
(`templateUrl`) and "Show code".

### Manifest

Own `angular-manifest` implementation uses same `argsSourceTransform`
but doesn't run story code. `.html` template stories, modal stories and
stories outside its static evaluator's subset get no usable snippet.

## Consequences

### Pros:

- Snippet has current values and follows every control change.
- No layout, router, form or value-output wrapper ends up in snippet.
- Modal stories show app API, service call; `Default` prints only
  changed fields.
- One `.html` file serves demo and its "Show code".
- AI agents get snippets built with same transform as "Show code" for
  stories with `render` template.

### Cons:

- Transform is regular expressions, not parser: odd value drops binding
  silently, prop named like arg shows arg's value.
- Dropped `''` is wrong where input default is not empty; dropped
  `false`, where input default is `true` and initial arg is not.
- `withLiveSource` runs `render` once more after every render, so
  `render` must be safe to run again.
- `withLiveSource` and `?raw` rely on today's Storybook internals:
  re-check after Storybook upgrade.
- Hand-written parts of modal snippets already differ from demo files;
  only naming pattern keeps hand-written ids unique.
- Not every snippet pastes as is: bindings left as written need app's
  own fields, demo `.html` lacks its class's handlers and state.
- Manifest and "Show code" differ: no usable manifest snippet for
  `.html` template, modal and some other stories; manifest keeps
  `[name]="false"` where meta args set `true` and story args `false`.
