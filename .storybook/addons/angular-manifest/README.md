# angular-manifest

Own implementation of the Storybook component manifest for Angular. It builds the manifest that `@storybook/addon-mcp`
serves to AI agents at `/manifests/components.json`. It runs in Node, has its own `tsconfig.json` and is excluded from
`.storybook/tsconfig.json`. The overview of all addons is in [../../README.md](../../README.md#addons).

## Pipeline

The `experimental_manifests` hook in `preset.ts` builds the manifest in these steps:

| Step | What happens | File |
|---|---|---|
| 1 | Takes the index entries with the `autodocs` tag and `subtype: story`, grouped by component id | `preset.ts` |
| 2 | Parses each story file with `loadCsf`; a file without `meta.component` is skipped | `preset.ts` |
| 3 | Finds the component in the Compodoc JSON: selector, inputs, outputs, deprecation; services from `injectables` | `compodoc.ts`, `selector.ts` |
| 4 | Evaluates the meta and every story export without running them | `static-eval.ts` |
| 5 | Builds the snippet of each story | `snippet.ts` |
| 6 | Builds the import line: the story's own `@ndw-ui-kit/*` component import first, else the entry points of `.storybook/tsconfig.json` | `entry-points.ts` |
| 7 | Writes `apiDescription`: inputs, outputs and the types they refer to; `parameters.angularManifest.usage` replaces the `Usage` line; services named in `parameters.angularManifest.services` become `subcomponents` | `api-description.ts`, `service-description.ts`, `type-source.ts` |
| 8 | Adds API-only entries for kit components without stories and for the named services | `preset.ts` |

## Why an interpreter

Stories build their templates in TypeScript: `render(args)`, helpers, `.map`, imports from other files. The manifest
hook runs in the Storybook Node process, where the implementation only parses story files (`loadCsf`); webpack bundles
them for the browser preview. Running them in Node would need a separate build of each story file with its imports: the
kit components, Angular and Storybook packages. `static-eval.ts` reads the code and computes the values instead. It
never runs story code.

## Supported subset

| Area | Supported |
|---|---|
| Values | Strings, numbers, booleans, `null`, `undefined`, template literals, arrays, objects, spread |
| Operators | `+ - * / %`, `=== !==`, `< > <= >=`, `&& \|\| ??`, `!`, unary `-` and `+`, `void`, `?:` |
| Access | Own properties, `?.`, computed keys, destructuring with defaults and rest |
| TypeScript | `as`, `satisfies`, `!` and type assertions are ignored; type-only imports and exports are skipped |
| Functions | Arrow functions, function expressions and declarations, object methods; no `async` or generators |
| Function bodies | `const`, `let`, `var`, function declarations, `return` and `if` / `else` with block-scoped branches; expression statements are skipped, not run |
| Array methods | `map`, `filter`, `flatMap`, `find`, `some`, `every`, `join`, `slice`, `includes`, `concat` |
| String methods | `toLowerCase`, `toUpperCase`, `trim`, `replace`, `replaceAll`, `split`, `startsWith`, `endsWith`, `includes`, `slice` |
| Globals | `Object.keys`, `Object.values`, `Object.entries`, `Object.fromEntries`, `Array.isArray`, `String`, `Number`, `Boolean` |

Any other expression, statement in a function body, method or global throws `Unresolvable`: loops, `new`, class
expressions, `this`, assignment expressions, `async`, namespace imports. Other top-level statements are ignored. A
top-level class throws only when it is read.

## Imports

| Import | Resolved as |
|---|---|
| `?raw` suffix (`./x.stories.html?raw`, `@sb/demos/x.component.html?raw`) | Checked first. Default import only: the text of the file at the path without the suffix, relative to the importing file or under a `paths` alias, used as written (no `.ts` / `index.ts` candidates); the file joins the mtime cache. A named import or a missing file is `Unresolvable` |
| Relative (`./story-args`) | Read as a file and evaluated |
| `@ndw-ui-kit/*` | Not read as files; a variable of the Compodoc JSON (`CompodocValues.variable`, which falls back to the variable's source file) |
| Other non-relative with a `/*` wildcard in `paths` of `.storybook/tsconfig.json`, such as `@sb/*` | Read as a file under the alias target |
| `@storybook/angular`, `storybook/test`, `@sb/helpers/args-to-source` | Built in, see below |
| Anything else | `Unresolvable: module <name>` |

Built-in packages (`BUILTIN_PACKAGES` in `snippet.ts`):

| Package | Export | What it is |
|---|---|---|
| `@storybook/angular` | `argsToTemplate` | Own implementation of the Storybook helper |
| `storybook/test` | `fn` | Returns a no-op function |
| `@sb/helpers/args-to-source` | `argsSourceTransform` | Stand-in that calls the real helper |

## Limits

| Limit | Value | Why |
|---|---|---|
| Callable functions | Only functions wrapped by `callable()` can be invoked: the evaluator's closures, the whitelisted methods, the globals and the built-in packages | A call of any other function is `Unresolvable` |
| Forbidden keys | `__proto__`, `constructor`, `prototype` | No access to the prototype chain |
| `MAX_MODULE_DEPTH` | 10 | Imports and re-exports stop at ten levels |
| `MAX_CALL_DEPTH` | 200 | Recursion stops at 200 nested calls |
| Object properties | Lazy and memoized | A property is computed when it is read, once |
| Circular references | `Unresolvable` | A value that needs itself cannot be computed |

The limits keep the evaluation bounded and deterministic. This is not a security sandbox.

## Snippet order

`buildSnippet` in `snippet.ts` picks the story code in this order:

| Step | Rule |
|---|---|
| 1 | `parameters.docs.source.code` of the story itself (not of the meta), if it is a non-empty string |
| 2 | Otherwise the `render` of the story, or of the meta if the story has none; its `template` is the code |
| 3 | Without any `render`, a host element built from the preferred selector and `argsToTemplate(args)` |

`render` is called with `(args, {id, name, title, args})` only: no globals, no view mode. `args` are the meta args plus
the story args.

The code then goes through the transform: `parameters.docs.source.transform` of the story, else of the meta (a story
transform that cannot be read counts as missing). If there is no transform, the call of it fails or it returns a
non-string, `argsSourceTransform` runs directly. The last step is
`tidy`: it trims, removes the common indent and collapses repeated spaces and blank lines.

## Meta parameters

| Parameter | Type | Effect |
|---|---|---|
| `parameters.angularManifest.usage` | string (markdown) | Replaces the generated `**Usage:**` line, e.g. for a component that is opened through a service and never placed in a template |
| `parameters.angularManifest.services` | string[] | Each name that is a Compodoc injectable exported from an entry point becomes a subcomponent of the entry (import, inject line, public methods, a pointer to the service entry) and gets one API-only entry `api-<entry>-<name>` (the same plus the kit classes its public signatures name and the referenced types). An unknown name is logged and skipped; a value that is not a string array is logged |

## Failure modes

| What fails | Result |
|---|---|
| A story export cannot be evaluated | `safeExport` returns `{}`; the snippet comes from the meta `render` or meta args, with no log of its own; a modal story's `<sb-modal-opener>` snippet is then logged (row below) |
| A snippet contains `<sb-modal-opener` | Log `angular-manifest: <id> snippet is the <sb-modal-opener> template, not the service call; …`; the snippet stays |
| The story's static `docs.source.code` cannot be evaluated | Dropped silently, with no log; the snippet comes from the next step of [Snippet order](#snippet-order): the `render`, else the host element |
| The `render` of a story is outside the subset | The story gets no snippet; log `angular-manifest: no snippet for <id>: <reason>` |
| `angularManifest.services` is not a string array | Log `angular-manifest: <id>: angularManifest.services is not a string array`; the string items are used |
| A name in `angularManifest.services` is not an exported injectable | Log `angular-manifest: <id>: <name> is not an exported injectable`; skipped |
| A service named in `angularManifest.services` fails | Log `angular-manifest: <id>: <name> failed: <message>`; the subcomponent is left out, the entry stays |
| A component fails (for example "X is not in the Compodoc JSON") | Log `angular-manifest: <id> failed: <message>`; the component gets an `error` entry |
| The whole build fails | Log `angular-manifest: manifest build failed`; the exit code is 1 in a production build |
| A story is not `autodocs` or has no `subtype: story` | Not in the manifest |
| A story file has no `meta.component` | Skipped |

A story has no snippet or a wrong one? Check in this order:

1. Is the story export evaluable? A failure there is silent: the story falls back to the meta `render` or meta args.
   Look for a wrong snippet that matches the meta instead of the story. Modal stories log the fallback.
2. Does the log have `no snippet for <id>`? The reason names the construct outside the subset.
3. Does the story use an import from [Imports](#imports) that is not resolvable?
4. Does the `render` read something the evaluator does not give it, such as globals or the view mode?

## Types

`type-source.ts` reads interface and type alias declarations and class type parameters verbatim from the library
sources. The Compodoc JSON merges generic arguments (`Record<K | V>`), turns object types into `literal type` and has no
type parameters of components. `classMembers` reads the public instance members of a service and of the kit classes
its public signatures name: overload signatures (else the implementation signature), `readonly` properties with a type
annotation, and their JSDoc, without decorators. Getters, setters, mutable properties and `readonly` properties without
a type annotation are left out.

## Cache

The result is cached in memory. The key is the sorted story ids plus the modification times of `documentation.json`, the
story files and every file read by the evaluator and by `TypeSources`. A file that changes during the build drops the
cache. Compodoc runs only at start: after changing a component's inputs, restart Storybook.
