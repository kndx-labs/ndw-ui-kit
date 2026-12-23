# 001 Own angular-manifest implementation for the component manifest

- Status: Accepted
- Date: 2026-12-03

## Context and Problem Statement

`@storybook/addon-mcp` gives AI agents kit components through Storybook
MCP server. Server reads component manifest. For correct code, manifest
needs real selectors, inputs and outputs, imports and story snippets.

Current version Storybook does not build manifest for Angular components.
Third-party `storybook-addon-angular-manifest` builds one,
but breaks attribute selectors (`<ndwu-button>` instead of
`<button ndwu-button>`), builds snippets from args only and marks every
input required.

## Considered Options

1. **Third-party `storybook-addon-angular-manifest`.** Rejected: three
   defects listed in Context.
2. **Own implementation in `.storybook/addons/angular-manifest/`.**
   Accepted: fixes all three defects.

## Decision Outcome

Option 2 was chosen. Own implementation builds manifest from Compodoc
data and story code; [`main.ts`](../../main.ts) registers it before
`@storybook/addon-docs`, so MDX docs pages attach to its components.
Details: [`angular-manifest` README](../../addons/angular-manifest/README.md).

## Consequences

`@storybook/angular-vite` builds manifest itself; planned move to it
([README → Build](../../README.md#build)) may make own implementation
unneeded.

### Pros:

- Without it MCP server has no kit components: current Storybook
  builds no manifest for Angular.
- Agents get real selectors, kit imports and referenced types.
- Snippets come from story code, same transform as "Show code".
- "Required" flag matches `input.required()`.
- Components without stories and services that story meta names get
  API-only entry.

### Cons:

- Uses internal and experimental Storybook APIs; may break on upgrades.
  If whole manifest build fails, `build-storybook` and deployment fail.
- Static evaluator of story code reads only TypeScript subset: `render`
  outside it gets no snippet; story object it can't compute silently
  gets snippet from meta; modal fallback to `<sb-modal-opener>` is logged.
- Some snippets differ from "Show code".
- Compodoc runs only at start: input changes need Storybook restart.
  Compodoc config change or upgrade can silently change manifest.
- Nothing checks setup; wrong `paths` or addon order fails silently.
- About 2,400 lines of custom TypeScript.
