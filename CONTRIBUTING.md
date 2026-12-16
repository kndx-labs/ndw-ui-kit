# Contributing to NDW UI Kit

This guide is for anyone who wants to change `@ndw-ui-kit/core`: fix a bug, add a component or improve the tooling.
It covers the workflow from an idea to a merged pull request.

- [README.md](README.md): the maintainer reference (scripts, internal agreements, component tokens).
- [src/lib/README.md](src/lib/README.md): the consumer docs that ship with the package.
- [docs/codestyle/](docs/codestyle/): coding conventions.

## Table of contents

- [Before you start](#before-you-start)
- [Set up the environment](#set-up-the-environment)
- [Run the playground](#run-the-playground)
- [Storybook](#storybook)
- [Run the tests](#run-the-tests)
- [Try the build in your app](#try-the-build-in-your-app)
- [Code requirements](#code-requirements)
- [Icons and pictograms](#icons-and-pictograms)
- [Branches, commits and pull requests](#branches-commits-and-pull-requests)
- [Review process](#review-process)

## Before you start

- Open a GitHub issue to discuss the change first, or go straight to a PR.
- Changes to the public API, or work that will span several PRs, start with a design doc:
  - an RFC (request for comments): see [docs/architecture/RFC/README.md](docs/architecture/RFC/README.md) and
    [GUIDE.md](docs/architecture/RFC/GUIDE.md);
  - an ADR (architecture decision record) for an accepted decision: copy the
    [ADR template](docs/architecture/ADR/000%20architecture-decision-record-template.md).
- If the change affects public behavior, plan to update [src/lib/README.md](src/lib/README.md) in the same PR.

## Set up the environment

You need **Node.js 22.12 or later** (Storybook's ESLint plugin and Compodoc need it) and Git.
Yarn **4.4.1** is pinned in `packageManager` in [package.json](package.json),
and Corepack provides it:

```shell
corepack enable
git clone git@github.com:kndx-labs/ndw-ui-kit.git
cd ndw-ui-kit
yarn install
yarn prepare
yarn prepare-icons && yarn prepare-pictograms
```

If you don't have write access to this repository, clone your fork instead.
`yarn prepare` installs the Husky git hooks. The last line generates
the git-ignored icon and pictogram sprites in `src/lib/assets/`;
without them the playground shows no icons (`yarn build` generates them too).

## Run the playground

The playground (`src/playground`) is a local app for checking components by hand.

```shell
yarn start
```

It serves at <http://localhost:4200>. Each component has a page at `/component/<name>/<tab>`,
for example `/component/ndwu-tag/sandbox`. Widgets have pages at `/widget/<name>/<tab>`.

| Command                         | Localization setup                                                         |
|---------------------------------|----------------------------------------------------------------------------|
| `yarn start`                    | `@ngx-translate/core` (default configuration)                              |
| `yarn playground:ngx-translate` | the same, as an explicit `ngx-translate` build configuration               |
| `yarn playground:no-l10n`       | no-op translation provider, to check the library without real localization |

### Showcases

Component showcases live in `src/playground/app/lib-component-showcase/<name>/`, widget showcases in
`lib-widget-showcase/`. A showcase usually has:

- `overview/`: usage examples;
- `sandbox/`: interactive controls and token overrides (see [Component tokens](README.md#component-tokens));
- `localization/<name>-showcase.json`: English source strings;
- `localization/de/<name>-showcase.json`: German translations.

`yarn test` and every playground script except `yarn playground:no-l10n` merge the localization files into
`src/playground/assets/i18n/` through `scripts/merge-playground-i18n.ts`. Edit the per-showcase files, not the
merged output.

A new component gets [Storybook](#storybook) stories instead of a showcase. Existing showcases stay until the
playground is removed. An existing showcase is registered in `lib-component-showcase/showcase-registry.ts`;
in `COMPONENTS_LIST`, `COMPONENT_TABS`, `SHOWCASE_NAMES`, `MENU_ITEMS` (and `READY_FOR_REVIEW_COMPONENTS` when it's
ready) in `app/app.constants.ts`; in `ComponentName` in `app/app.types.ts`; and by its name and description in
`src/playground/localization/components.json` and `de/components.json`. Widgets and examples follow the same
pattern: `widget-registry.ts` / `example-registry.ts`, the `WIDGET*` / `EXAMPLE*` constants and the `WidgetName` /
`ExampleName` types.

## Storybook

Storybook is replacing the playground, component by component.

```shell
yarn storybook
yarn build-storybook
```

`yarn storybook` serves at <http://localhost:6006>, `yarn build-storybook` writes `dist/storybook`. Compodoc reads the
library once at start: after changing a component's inputs, restart Storybook. The dev server also runs an MCP server
for AI agents; how to connect one: the `Guides/AI Agents` page.

### Where things go

| What | Where |
|---|---|
| Stories of a component | `<component-file-name>.stories.ts` next to the component in `src/lib`, e.g. `ndwu-button.stories.ts` |
| Pages that don't belong to one component (`Introduction`, `Guides`) | `src/storybook/` |
| Storybook config, providers, decorators, shared helpers | `.storybook/`, described in [.storybook/README.md](.storybook/README.md) |

Stories get no `.scss` files: `ng-package.json` copies `*.scss` from `src/lib` into the package.

Titles follow the entry point: `Core/<Name>`, `Core/<Group>/<Name>` for families (`Core/Button/Button`),
`Form Field/<Name>`, `Widgets/<Name>`; pages in `src/storybook/` use `Introduction` and `Guides/<Page>`. Full table:
[Story titles](.storybook/README.md#story-titles).

### Writing stories

- Exports are PascalCase. `Default` has a control for every input; each other story shows one aspect of the
  component with `parameters: {controls: {disable: true}}`.
- `component:` is the real component. Use `render` with `argsToTemplate` when the story binds the `size` host
  directive, a native DOM event or projected content.
- Import the kit through entry-point aliases (`@ndw-ui-kit/core`, ...), shared helpers through `@sb/*`.
- Set every control's starting value in `meta.args`, so the Controls panel shows the current value.
- "Show code" is what app developers copy, so it must be plain markup: `argsSourceTransform` for stories with
  controls, literal templates for fixed stories, layout in decorators.
- Leave `size` unset and don't pin a theme (no `globals.theme`), so the toolbars apply.
- A component ready for review gets `tags: ['autodocs', 'ready']`; a new docs page gets a card in
  `src/storybook/introduction/introduction.cards.ts`.
- The Accessibility panel runs axe on every story, and CI fails on any violation (`yarn test:storybook`). To turn off
  a rule for one story, add `{id: '<rule-id>', enabled: false}` to `parameters.a11y.config.rules` with a one-line
  comment in one of the forms in [Accessibility checks](.storybook/README.md#accessibility-checks).

Everything else (args, descriptions, templates in files, CSS tokens, controlled inputs, forms, overlays, dialogs):
[Story recipes](.storybook/README.md#story-recipes).

## Run the tests

```shell
yarn test
```

This runs `ng test playground` with the Vitest runner. Specs are `*.spec.ts`
files next to the source in `src/lib`. Add or update specs for
new logic and bug fixes.

To run only some specs, pass `--include`. Its paths are relative
to `src/playground`, not to the repository root, and
can be globs. Add `--watch` to rerun the specs on every change:

```shell
yarn test --include "../lib/widgets/schedule-editor/layout/schedule-blocks.utils.spec.ts"
yarn test --include "../lib/widgets/schedule-editor/**/*.spec.ts" --watch
```

## Try the build in your app

The playground doesn't catch packaging problems, such as a missing export
or asset. To check the library in a real Angular app, use one of these:

- **Fast iteration.** Generate the sprites once, then rebuild on every
  change into `dist/ndw-ui-kit`:

  ```shell
  yarn prepare-icons && yarn prepare-pictograms
  yarn watch
  ```

  In your app, link the package (`yarn link` or a `file:` dependency
  on `dist/ndw-ui-kit`) and set `"preserveSymlinks": true` in the build options
  in its `angular.json`. Without it, the app loads a second copy of
  `@angular/core` from the linked package. `yarn watch` doesn't
  generate the sprites, hence the first command.

- **As released.** Build the package and install the tarball in your app:

  ```shell
  yarn build
  npm pack ./dist/ndw-ui-kit
  ```

## Code requirements

| Tool      | Checks                                                        | Command            | Config                               |
|-----------|---------------------------------------------------------------|--------------------|--------------------------------------|
| dprint    | formatting of `src/**/*.ts`, `scripts/**/*.ts`                | `yarn fmt`         | [dprint.json](dprint.json)           |
| ESLint    | TypeScript, `*.component.html` and `*.stories.html` templates | `yarn lint:ts`     | [eslint.config.js](eslint.config.js) |
| Stylelint | `src/**/*.scss` (relaxed for the playground)                  | `yarn lint:styles` | [.stylelintrc.js](.stylelintrc.js)   |

```shell
yarn lint-all      # ESLint + Stylelint, reports only
yarn lint-all-fix  # Stylelint --fix, then dprint, then ESLint --fix
```

`yarn lint-all` must report **0 errors** before you open a PR. Review the diff after `lint-all-fix` before you commit.

Follow the conventions in [CODESTYLE.md](docs/codestyle/CODESTYLE.md), [NAMING.md](docs/codestyle/NAMING.md) and
[CSS.md](docs/codestyle/CSS.md). Code must work in the browsers listed in [.browserslistrc](.browserslistrc).

Where things go:

| Path             | Contents                                        |
|------------------|-------------------------------------------------|
| `src/lib`        | The library, see below                          |
| `src/playground` | The playground app                              |
| `scripts`        | tsx scripts for codegen, sprites and publishing |
| `docs`           | Codestyle, ADRs and RFCs                        |

Inside `src/lib`, the root entry point (`@ndw-ui-kit/core`) is made of:

| Path               | Contents                                                                                                                                                                                 |
|--------------------|------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| `core/components/` | One folder per component, named after it; `field-frame/` is the frame of `ndwu-form-field`. Layers and placement rules: [ADR 011](docs/architecture/ADR/011-source-folder-layout.md)     |
| `core/directives/` | Shared directives (size, adaptive size, resize observer)                                                                                                                                 |
| `core/services/`   | Root services (interaction registry)                                                                                                                                                     |
| `core/tokens/`     | Angular DI tokens                                                                                                                                                                        |
| `styles/`          | SCSS mixins, themes, colors, typography and spacing tokens                                                                                                                               |
| `assets/`          | Fonts and the generated, git-ignored sprites                                                                                                                                             |
| root files         | `public-api.ts`, `options.ts`, `shared.types.ts`, `pictogram-presets.ts`; generated `icon-names.ts`, `icon-names.base.ts`, `pictogram-names.ts`; hand-edited `icon-names.base.manual.ts` |

Secondary entry points have their own `ng-package.json` and are imported as `@ndw-ui-kit/core/<entry>`:

| Entry point          | Contents                                                                                                                                                                  |
|----------------------|---------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| `aria`               | Headless combobox and listbox directives                                                                                                                                  |
| `form-field`         | `components/` (`<name>-field` form-control wrappers such as `input-field`, `select-field`), `parts/` (`helper-message`), `classes/` (wrapper base classes), `validation/` |
| `l10n`               | Localization pipes (`localize`, `localizeHtml`, `localizeIf`), providers and the translation service                                                                      |
| `l10n/ngx-translate` | The `@ngx-translate/core` adapter                                                                                                                                         |
| `popover`            | Overlay host, trigger directive, dropdown, tooltip and popover panel controllers                                                                                          |
| `table`              | The table, its rows, cells, sorting, column resize and pinning, row drag, paginator and toolbar                                                                           |
| `utils`              | Shared helpers (DOM, coercion, IDs, files, breakpoints, size flags, theme class and class list)                                                                           |
| `widgets`            | Composed widgets: empty state, file upload, schedule editor                                                                                                               |

A new component goes to `core/components/<name>/` and is exported from `core/components/index.ts`, unless it belongs
to `table` or `widgets`; its form wrapper goes to `form-field/components/<name>-field/`. The full rules are in
[ADR 011](docs/architecture/ADR/011-source-folder-layout.md).

Export new public symbols from their entry point: for the root one, the `index.ts` of `core/components`,
`core/directives`, `core/services` or `core/tokens` (re-exported by `src/lib/public-api.ts`), or the `index.ts` of a
secondary entry point. New tokenized components follow the
[component tokens checklist](README.md#when-adding-a-new-tokenized-component).

### Checks before a PR

CI (`.github/workflows/ci.yml`) runs lint, tests, the release build and the Storybook accessibility check on every
pull request to `master`. Run `yarn prepare` once to install the Husky git hooks; they don't run these checks, so run
them yourself before you push:

```shell
yarn lint-all
yarn test
yarn build
yarn check-base-icons
```

If you changed stories or component markup, also run `yarn test:storybook` against Storybook on port 6006
([Accessibility checks](.storybook/README.md#accessibility-checks)).

If you changed anything in `scripts/`, also run `yarn build:to-publish`.

`yarn build` runs `prepare-icons` and `prepare-pictograms` first, so it can rewrite the tracked
`src/lib/icon-names.ts`, `src/lib/icon-names.base.ts` and `src/lib/pictogram-names.ts`. Commit them only when your
change needs them (see [Using icons in the library](#using-icons-in-the-library)), and discard other regenerated
changes.

Before you open the PR, make sure that:

- [ ] `yarn lint-all`, `yarn test`, `yarn build` and `yarn check-base-icons` pass;
- [ ] `yarn build:to-publish` passes, if you changed `scripts/`;
- [ ] regenerated icon and pictogram files your change doesn't need are discarded;
- [ ] [src/lib/README.md](src/lib/README.md) is updated, if public behavior changed;
- [ ] a new component has a showcase with English and German strings;
- [ ] breaking changes are listed in the PR description.

## Icons and pictograms

### Using icons in the library

- Icon and pictogram names come from the generated `src/lib/icon-names.ts` and `src/lib/pictogram-names.ts`.
- Never edit generated files by hand: `icon-names.ts`, `icon-names.base.ts`, `pictogram-names.ts` and the sprites in
  `src/lib/assets/`.

If a library component starts using a new icon:

1. Reference it through `NDWU_ICON_NAME` (for example `NDWU_ICON_NAME.WARNING_S`). Templates are scanned only for
   `NDWU_ICON_NAME.*`; in TypeScript a plain string counts only when it's typed as `NdwuIconName`.
2. Run `yarn prepare-icons`. It adds the icons used in `src/lib` to the core sprite list (`icon-names.base.ts`).
3. Run `yarn check-base-icons` to confirm the list is up to date.
4. Commit `icon-names.base.ts` together with the component change.

Icons needed at runtime that the scan can't detect, such as a fallback icon, go to
`src/lib/icon-names.base.manual.ts`. Keep that list tiny.

Design tokens, icons and pictograms are synced from Figma automatically.
Don't sync them in your PR.

Background: [README internal agreements](README.md#internal-agreements),
[ADR 002](docs/architecture/ADR/002-split-icon-sprite.md),
[ADR 003](docs/architecture/ADR/003-custom-sprite-builder-for-consumers.md).

## Branches, commits and pull requests

### Branches

Branch off `master`. If you don't have write access to this repository,
push the branch to your fork and open the PR from there. Name the branch
with a short kebab-case slug, for example `fix-listbox-keyboard-handlers`:

```shell
git fetch origin
git switch -c <slug> origin/master
```

### Commits

Commits on your branch use `(type) scope: summary`. The scope is the path you changed, for example `lib/core/tag` or `playground/tag`. List several siblings in braces:
`lib/core/{checkbox, radio, toggle}`. Write the summary in the imperative mood and in lowercase.

| Type     | Use for                                                             |
|----------|---------------------------------------------------------------------|
| `task`   | Feature work                                                        |
| `fix`    | A bug fix                                                           |
| `ref`    | A refactoring without behavior change                               |
| `chore`  | Tooling, config, dependencies, cleanup, playground and small tweaks |
| `docs`   | Documentation                                                       |
| `review` | Changes that answer PR feedback                                     |

Examples:

```text
(task) lib/core/tag: implement tag component
(docs) lib: document tag usage and keyboard removal
(review) lib/core/tag: keep touch target unclipped
```

Bots use `chore(sync): …`, and RFC PRs use the `rfc:` prefix.

### Pull requests

PRs target `master` and are **squash-merged**. The PR title becomes the commit
on `master`, so write it as `scope: summary` without the type. GitHub appends
the PR number:

```text
lib/core: add tag component (#31)
lib/aria/listbox: fix keyboard navigation and active item (#34)
scripts/publish: add safety checks (#37)
```

Keep one concern per PR. A suggested structure for the description
(skip empty sections):

| Section               | Content                                                                                                                    |
|-----------------------|----------------------------------------------------------------------------------------------------------------------------|
| `## Summary`          | What problem this solves and how                                                                                           |
| `## Changes`          | What changed, grouped by area                                                                                              |
| `## Breaking changes` | What breaks for consumers and how to migrate                                                                               |
| `## Verification`     | Commands you ran, the playground page to check (for example `/component/ndwu-tag/sandbox`), screenshots for visual changes |
| `## Notes`            | Limitations, follow-ups                                                                                                    |

Don't edit `src/lib/CHANGELOG.md`: it's written at release time
from PR descriptions, so list every breaking change in yours.

## Review process

This is a team agreement; GitHub doesn't enforce it.

1. Get one approval from a maintainer.
2. Reply to every review comment: fix it in a new `(review)` commit, or explain
   why not. You don't need to force-push: the PR is squashed on merge.
3. Merging `master` into your branch to resolve conflicts is fine.
4. Resolve the threads you addressed and re-request review.

Reviewers usually look at:

- the change matches the issue or PR description, and nothing unrelated;
- public API naming and entry-point exports;
- keyboard support, ARIA attributes and focus handling;
- theming through component tokens, in the light and dark themes;
- user-facing strings go through `localize` / `localizeHtml`,
  with English and German playground strings.
