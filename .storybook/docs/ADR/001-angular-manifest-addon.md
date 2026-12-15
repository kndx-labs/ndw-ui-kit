# 001 Local angular-manifest preset for the component manifest

- Status: Accepted
- Date: 2026-12-03

## Context and Problem Statement

`@storybook/addon-mcp` gives AI agents kit components through Storybook
MCP server (MCP, Model Context Protocol, lets AI agents call tools), so
agents no longer need to read library sources. MCP server reads
component manifest: Storybook serves it at
`/manifests/components.json`, builds it from `experimental_manifests`
preset hook if `features.componentsManifest` on.

For agents to write correct code, manifest must carry real selectors
(attribute selectors such as `<button ndwu-button>`), inputs and outputs
with correct "required" flag, import lines from kit entry points,
referenced types and story snippets.

No Storybook manifest for `@storybook/angular` (webpack), kit framework:

- [framework support table](https://storybook.js.org/docs/ai/reference/manifests#framework-support)
  lists `@storybook/angular` as not supported;
  `@storybook/angular-vite` generates manifest by default;
- Storybook 10.6.5: only `@storybook/addon-docs`, among installed
  Storybook packages, has `experimental_manifests` hook. That hook only
  adds MDX docs pages, attaches them to component manifest that
  another hook already built.

Third-party `storybook-addon-angular-manifest` builds manifest for
Angular, with three defects: broke attribute selectors (`<ndwu-button>`
instead of `<button ndwu-button>`), built snippets from args only and
marked every input as required.

## Considered Options

1. **Third-party `storybook-addon-angular-manifest`.** Rejected: three
   defects listed in Context.
2. **Local preset in `.storybook/addons/angular-manifest/`.** Accepted:
   parses selectors with `CssSelector`, marks only
   `input.required()` inputs required, builds snippets from story code,
   so has none of three defects.

## Decision Outcome

Option 2 was chosen. Local Storybook preset,
`.storybook/addons/angular-manifest/preset.ts`, builds manifest.
[`main.ts`](../../main.ts) registers it before
`@storybook/addon-docs` and sets `features.componentsManifest: true`.

Storybook runs `experimental_manifests` hooks in addon list order, each
on result of previous one. Preset adds its entries to components already
there, replaces any with same id. `@storybook/addon-docs` hook then
attaches MDX docs pages to these components; in opposite order it would
find no components, and manifest would lose MDX docs
pages attached to story file.

Preset generates:

- selector: `selector` from Compodoc (documentation generator whose JSON
  describes each component's API),
  parsed with `CssSelector` from `@angular/compiler`;
- story snippets: static evaluation of each story's `render` / `template`,
  then "Show code" source transform: `parameters.docs.source.transform`
  of story, else of meta; without one, `argsSourceTransform`
  ([`args-to-source.ts`](../../helpers/args-to-source.ts)), which writes
  current arg values into template;
- import line: story's own `@ndw-ui-kit/*` import, else `@ndw-ui-kit/*`
  aliases in `paths` of `.storybook/tsconfig.json` whose folder has
  `ng-package.json`, e.g. `@ndw-ui-kit/core/popover`; component that none
  of them exports gets `@ndw-ui-kit/core`;
- inputs and outputs from Compodoc;
  input required only when declared with `input.required()`;
- referenced types, read from TypeScript sources because Compodoc merges
  generic arguments; up to 8 per component;
- API-only entries (`api-*`) for kit components without stories.

Preset skips story files without `meta.component`, such as modal ones.

Stories build templates in TypeScript: `render(args)`, helpers, `.map`,
imports from other files. Manifest hook runs in Storybook Node process,
where preset only parses story files (`loadCsf`); webpack bundles story
files for browser preview. Running stories in Node would need separate
build of each story file with its imports: kit components, Angular and
Storybook packages. So snippets come from static evaluator,
`static-eval.ts`, that reads code and computes values. Story can still
set `parameters.docs.source.code` by hand;
that code comes before evaluated `render`.

Result cached in memory, keyed by story ids and modification times
of files it reads.

`.storybook/tsconfig.json` excludes preset, which is Node code
with its own `tsconfig.json`.

Pipeline, supported TypeScript subset and failure modes:
described in [preset's README](../../addons/angular-manifest/README.md).

## Consequences

Possible future direction: `@storybook/angular-vite` builds manifest
itself, so planned move to it with Angular 21 upgrade
([README → Build](../../README.md#build)) may make preset unneeded.

### Pros:

- Agents get real selectors (`<button ndwu-button …>`), imports from kit
  entry points and referenced types.
- Snippets come from story code, not from args only, through same
  transform as "Show code"; Cons show where both still differ.
- "Required" matches `input.required()`.
- Components without stories get API-only entry with import line.

### Cons:

- Preset uses `storybook/internal` APIs and `experimental_manifests`
  hook, which Storybook names experimental; both may break on upgrades.
  If whole manifest build fails, `build-storybook` exits with code 1
  and deployment fails to publish.
- Evaluator reads only TypeScript subset
  ([supported subset](../../addons/angular-manifest/README.md#supported-subset)).
  `render` outside it gives log line and no snippet; story object it
  can't compute gets snippet from meta, with no log line.
- Some snippets differ from "Show code": `.html?raw` template gives
  demo host element (`<sb-context-menu />`) or none, and story arg
  `false` over meta arg `true` gives `[name]="false"` where "Show code"
  has no binding: preset takes initial args from meta only.
- Compodoc runs only at start: after changing component inputs, restart
  Storybook. Change to `compodocArgs` in `angular.json` or Compodoc upgrade
  can change manifest without error: field missing from
  `.storybook/documentation.json` reads as empty.
- Nothing checks setup: components of new entry point missing from
  `paths` in `.storybook/tsconfig.json` silently get `@ndw-ui-kit/core`
  and no API-only entries, and preset listed after `@storybook/addon-docs`
  loses MDX docs pages attached to story files.
- About 2,400 lines of custom TypeScript at merge, most in
  `static-eval.ts`, `compodoc.ts` and `preset.ts`.
