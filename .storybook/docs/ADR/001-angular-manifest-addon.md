# 001 Local angular-manifest preset for the component manifest

- Status: Accepted
- Date: 2026-12-03
- Relevant PR(s): https://github.com/kndx-labs/ndw-ui-kit/pull/92

## Context and Problem Statement

`@storybook/addon-mcp` gives AI agents the kit's components through the
Storybook MCP server (MCP, the Model Context Protocol, lets AI agents
call tools), so they no longer have to read the library sources.
The MCP server reads the component manifest, which Storybook serves at
`/manifests/components.json` and builds from the `experimental_manifests`
preset hook when `features.componentsManifest` is on.

For an agent to write correct code, the manifest must carry real selectors
(attribute selectors such as `<button ndwu-button>`), inputs and outputs
with a correct "required" flag, import lines from the kit entry points,
referenced types and story snippets.

Storybook does not build this manifest for `@storybook/angular`
(webpack), the kit's framework:

- the [framework support table](https://storybook.js.org/docs/ai/reference/manifests#framework-support)
  lists `@storybook/angular` as not supported;
  `@storybook/angular-vite` generates the manifest by default;
- in Storybook 10.6.5 only `@storybook/addon-docs`, among the
  installed Storybook packages, has an `experimental_manifests` hook.
  That hook only adds MDX docs pages and attaches them to a component
  manifest that another hook has already built.

The third-party `storybook-addon-angular-manifest` builds this manifest
for Angular, but with three defects: it broke attribute selectors
(`<ndwu-button>` instead of `<button ndwu-button>`), built snippets from
args only and marked every input as required.

## Considered Options

1. **Third-party `storybook-addon-angular-manifest`.** Rejected: the
   three defects listed in the Context.
2. **Local preset in `.storybook/addons/angular-manifest/`.** Accepted:
   it parses the selectors with `CssSelector`, marks only
   `input.required()` inputs as required and builds snippets from the story
   code, so it has none of the three defects.

## Decision Outcome

Option 2 was chosen. A local Storybook preset,
`.storybook/addons/angular-manifest/preset.ts`, builds the manifest.
[`main.ts`](../../main.ts) registers it before `@storybook/addon-docs`
and sets `features.componentsManifest: true`.

Storybook runs the `experimental_manifests` hooks in the order the addons
are listed, each on the result of the one before. The preset adds its
entries to the components already there, replacing any with the same id.
The `@storybook/addon-docs` hook then attaches MDX docs pages to these
components; in the opposite order it would find no components, and MDX
docs pages attached to a story file would be missing from the manifest.

The preset generates:

- the selector: the `selector` from Compodoc (a documentation
  generator whose JSON describes each component's API), parsed
  with `CssSelector` from `@angular/compiler`;
- story snippets: a static evaluation of each story's `render` /
  `template`, then the source transform that "Show code" uses,
  `parameters.docs.source.transform` of the story, else of the meta;
  without one, `argsSourceTransform`
  ([`args-to-source.ts`](../../helpers/args-to-source.ts)), which
  writes the current arg values into the template;
- the import line: the story's own `@ndw-ui-kit/*` import, else the
  `@ndw-ui-kit/*` aliases in `paths` of `.storybook/tsconfig.json` whose
  folder has an `ng-package.json`, e.g. `@ndw-ui-kit/core/popover`; a
  component none of them exports gets `@ndw-ui-kit/core`;
- inputs and outputs from Compodoc; an input is required only when declared
  with `input.required()`;
- referenced types, read from the TypeScript sources because Compodoc
  merges generic arguments; up to 8 per component;
- API-only entries (`api-*`) for kit components without stories.

A story file without `meta.component`, such as the modal
ones, is skipped by the preset.

Stories build their templates in TypeScript: `render(args)`, helpers,
`.map`, imports from other files. The manifest hook runs in the Storybook
Node process, where the preset only parses story files (`loadCsf`);
webpack bundles the story files for the browser preview. Running the
stories in Node would need a separate build of each story file with its
imports: the kit components, Angular and Storybook packages. So snippets
come from a static evaluator, `static-eval.ts`, that reads the code and
computes the values. A story can still set `parameters.docs.source.code`
by hand; that code comes before the evaluated `render`.

The result is cached in memory, keyed by the story ids and the
modification times of the files it reads.

The preset is Node code with its own
`tsconfig.json`, excluded from `.storybook/tsconfig.json`.

The pipeline, the supported subset of TypeScript and the failure modes are
in [the preset's README](../../addons/angular-manifest/README.md).

## Consequences

A possible future direction: `@storybook/angular-vite` builds the manifest
itself, so the planned move to it with the Angular 21 upgrade
([README → Build](../../README.md#build)) may make the preset unneeded.

### Pros:

- Agents get real selectors (`<button ndwu-button …>`), imports from the kit
  entry points and referenced types.
- Snippets come from the story code, not from args only, through the
  same transform as "Show code"; the Cons show where the two still differ.
- "Required" matches `input.required()`.
- Components without stories get an API-only entry with the import line.

### Cons:

- The preset uses `storybook/internal` APIs and the `experimental_manifests`
  hook, which Storybook names as experimental; both may break on upgrades.
  If the whole manifest build fails, `build-storybook` exits with code 1
  and the deployment fails to publish.
- The evaluator reads only a subset of TypeScript
  ([supported subset](../../addons/angular-manifest/README.md#supported-subset)).
  A `render` outside it gives no snippet and a log line; a story object it
  can't compute gets a snippet from the meta, with no log line.
- Some snippets differ from "Show code": an `.html?raw` template gives the
  demo host element (`<sb-context-menu />`) or none, and a story arg `false`
  over a meta arg `true` gives `[name]="false"` where "Show code" has no
  binding: the preset takes the initial args from the meta only.
- Compodoc runs only at start: after changing a component's inputs,
  restart Storybook. A Compodoc upgrade or a change to the `compodocArgs`
  in `angular.json` can change the manifest without an error: a field
  missing from `.storybook/documentation.json` reads as empty.
- Nothing checks the setup: the components of a new entry point missing
  from `paths` in `.storybook/tsconfig.json` silently get `@ndw-ui-kit/core`
  and no API-only entries, and the preset listed after
  `@storybook/addon-docs` loses the MDX docs pages attached to story files.
- About 2,400 lines of custom TypeScript at merge, most in `static-eval.ts`,
  `compodoc.ts` and `preset.ts`.
