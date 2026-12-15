# 001 Local angular-manifest preset for the component manifest

- Status: Accepted
- Date: 2026-12-03
- Relevant PR(s): https://github.com/kndx-labs/ndw-ui-kit/pull/92

## Context and Problem Statement

`@storybook/addon-mcp` gives AI agents the kit's components through the
Storybook MCP server (MCP, the Model Context Protocol, lets AI agents
call tools), so they no longer have to read the library sources.
The server serves a component manifest at `/manifests/components.json`.
Storybook builds it when `features.componentsManifest` is on, from the
`experimental_manifests` preset hook.

For an agent to write correct code, the manifest must carry real selectors
(attribute selectors such as `<button ndwu-button>`), inputs and outputs
with a correct "required" flag, import lines from the kit entry points,
referenced types and story snippets.

Storybook does not build this manifest for the kit's framework,
`@storybook/angular` (Webpack):

- the
  [framework support table](https://storybook.js.org/docs/ai/reference/manifests#framework-support)
  lists `@storybook/angular` as not supported;
  `@storybook/angular-vite` generates the manifest by default;
- in Storybook 10.6.5 only `@storybook/addon-docs`, among the
  installed Storybook packages, has an `experimental_manifests` hook.
  That hook only adds MDX docs and attaches them to components already
  in the manifest;
- the third-party `storybook-addon-angular-manifest` builds this
  manifest for Angular, but with three defects: it broke attribute
  selectors (`<ndwu-button>` instead of `<button ndwu-button>`), built
  snippets from args only and marked every input as required.

## Considered Options

Options marked "Not evaluated" are listed for the record: PR #92 did
not compare them with the chosen option.

1. **Third-party `storybook-addon-angular-manifest`.** Rejected: the
   three defects listed in the Context.
2. **Patch or fork `storybook-addon-angular-manifest`.** Not evaluated
   in PR #92. Snippets from the story code, not from args, are the
   largest part of the local preset (`static-eval.ts`); a patch would
   have to add them to the third-party code too.
3. **Run the stories**, in Node or in a headless browser, instead of
   reading their code. Not evaluated in PR #92. In Node it would need
   a separate build of each story file with its imports: the kit
   components, Angular and Storybook packages.
4. **Move to `@storybook/angular-vite`**, which generates the manifest
   itself. Not evaluated in PR #92: that framework needs Angular 21,
   and the kit is on Angular 20. The move is planned with the
   Angular 21 upgrade ([README → Build](../../README.md#build)).
5. **Local preset in `.storybook/addons/angular-manifest/`.** Chosen.

## Decision Outcome

Build the manifest with a local Storybook preset,
`.storybook/addons/angular-manifest/preset.ts`. [`main.ts`](../../main.ts)
registers it before `@storybook/addon-docs` and sets
`features.componentsManifest: true`.

Storybook runs the `experimental_manifests` hooks in the order the addons
are listed, each on the result of the one before. The preset adds its
entries to the components already there, replacing any with the same id.
The `@storybook/addon-docs` hook then attaches MDX docs pages to these
components; in the opposite order it would find no components, and MDX
pages attached to a story file would be missing from the manifest.

The preset generates:

- the selector: the `selector` from Compodoc (a documentation generator
  whose JSON describes each component's API), parsed with `CssSelector`
  from `@angular/compiler`;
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

The preset is Node code with its own `tsconfig.json`, excluded from
`.storybook/tsconfig.json`.

The pipeline, the supported subset of TypeScript and the failure modes are
in [the preset's README](../../addons/angular-manifest/README.md).

## Consequences

### Pros:

- Agents get real selectors (`<button ndwu-button …>`), imports from the kit
  entry points and referenced types.
- Snippets come from the story code, not from args only, through the
  same transform as "Show code"; the Cons show where the two still differ.
- "Required" matches `input.required()`.
- Components without stories still get an API-only entry with the import
  line.

### Cons:

- The preset uses `storybook/internal` APIs, which may break on Storybook
  upgrades.
- It depends on `experimental_manifests`, a hook Storybook names as
  experimental.
- The evaluator understands only a subset of TypeScript
  ([the supported subset](../../addons/angular-manifest/README.md#supported-subset)).
  Two cases give a missing or a wrong snippet:
  - a story's `render` uses code outside that subset: the story gets no
    snippet, and the log shows
    `angular-manifest: no snippet for <id>: <reason>`;
  - the evaluator can't compute the story object itself
    (`export const Default = {…}`): the snippet is built from the meta
    `render` or the meta args instead, with no log line, so it may not
    match the story.
- The evaluator can't resolve an `.html?raw` import: a story whose code or
  template comes from one gets the host element of the demo component it
  renders (`<sb-context-menu />`) or no snippet. Story files without
  `meta.component`, such as the modal ones, are skipped.
- `argsSourceTransform` keeps a `false` arg only when the initial arg
  is `true`, and the preset takes the initial args from the meta only,
  Storybook from the meta and the story. A story whose own args set
  `false` where the meta args set `true` gets `[name]="false"` in the
  manifest and no binding in "Show code".
- Custom code to maintain: about 2,400 lines of TypeScript in the preset
  folder at merge, most of it in `static-eval.ts`, `compodoc.ts` and
  `preset.ts`.
- Compodoc runs only at start: after changing a component's inputs, restart
  Storybook.
- The preset reads fields of the Compodoc JSON (`inputsClass`,
  `outputsClass`, `required`, `rawdescription`, `hostDirectives`,
  `miscellaneous.typealiases`) from `.storybook/documentation.json`, which
  the `compodocArgs` of both Storybook targets in `angular.json` write. A
  missing field reads as empty, so a Compodoc upgrade or a change to those
  args can change the manifest without an error.
- A new entry point must be added to `paths` in `.storybook/tsconfig.json`.
  Otherwise its components get `@ndw-ui-kit/core` in the import line, with
  no warning, and those without stories get no API-only entry.
- If the whole manifest build fails, `build-storybook` exits with code 1
  and the Storybook deployment fails to publish. A failure in one
  component only gives it an `error` entry and a log line.
- The preset must stay before `@storybook/addon-docs` in the `addons`
  list of `main.ts`. In the opposite order the MDX pages attached to a
  story file are missing from the manifest, and nothing checks the
  order.
- The preset exists because `@storybook/angular` (Webpack) builds no
  component manifest. `@storybook/angular-vite` builds one, so the
  planned move to it ([README → Build](../../README.md#build)) means
  checking again whether the preset is still needed.
