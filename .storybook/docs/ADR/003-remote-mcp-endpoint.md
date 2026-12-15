# 003 Remote docs MCP endpoint on Cloudflare Pages

- Status: Accepted
- Date: 2026-12-03
- Relevant PR(s): https://github.com/kndx-labs/ndw-ui-kit/pull/96

## Context and Problem Statement

The MCP server of `@storybook/addon-mcp` (MCP, the Model Context
Protocol, lets AI agents call tools) runs only on the dev server
(`yarn storybook`). The static build and the published Storybook serve
files only, so an agent needs a running local Storybook of the kit
repository. Goal: agents read the kit's component docs from the
published Storybook, without a local Storybook.

The published Storybook is a Cloudflare Pages project (the Storybook
Pages project below). Serving MCP from it needs a server-side `/mcp`
endpoint there. The endpoint can read the manifests the static build
already contains: `manifests/components.json`, built by the kit's own
preset in `.storybook/addons/angular-manifest/`, and `manifests/docs.json`,
the manifest of the MDX docs pages. `@storybook/mcp` is a separate package
with the docs tools of the addon (`docs-list`, `docs-show`,
`docs-show-story`); it exports `createStorybookMcpHandler`, a request
handler that runs outside Storybook. The addon does not depend on
`@storybook/mcp`: the addon's own bundle contains the same tools.

Server code on Pages runs as a worker in workerd, the Cloudflare Workers
runtime, not in Node. Node built-ins (`node:*` imports) are available
only through a compatibility flag, a Cloudflare runtime switch such as
`nodejs_compat`. Two constraints follow:

- `@storybook/mcp@10.6.5` starts `dist/index.js` with a CJS compatibility
  banner that calls `fileURLToPath(import.meta.url)` at import time. In
  workerd `import.meta.url` is `undefined`, so the worker fails to load.
- `tmcp`, a dependency of `@storybook/mcp`, imports `node:async_hooks`, so
  the worker needs the `nodejs_compat` compatibility flag.

## Considered Options

The decision answers three questions: where MCP runs, how the worker
avoids the load failure, and where `nodejs_compat` is set.

Where MCP runs:

1. **Keep MCP on the dev server only.** Rejected: it does not meet the goal.
2. **A worker in the Storybook Pages project, Pages advanced mode.** In
   advanced mode a `_worker.js` file in the build output handles
   server-side requests, and `_routes.json` lists the paths that invoke
   it. Accepted: the published Storybook serves `/mcp` itself, and every
   other path stays a static file.

How the worker avoids the load failure:

3. **`@storybook/mcp` as published.** Rejected: the worker fails to load
   (the first constraint above).
4. **A Yarn patch that deletes the banner from `dist/index.js`.**
   Accepted: without the banner the worker loads in workerd.

Where `nodejs_compat` is set:

5. **A root `wrangler.toml`**, the Cloudflare config file, in the repo.
   Rejected: it would also apply to the playground, the other Pages
   project built from this repository. A Pages `wrangler.toml` sets the
   build output directory and the compatibility flags of the project that
   reads it, so the playground would get the Storybook settings.
6. **A setting of the Storybook Pages project**, outside the repo.
   Accepted: it applies to the Storybook Pages project only.

## Decision Outcome

Options 2, 4 and 6 were chosen. Published Storybook deployments expose a
docs-only MCP endpoint at `<deployment-url>/mcp` with `docs-list`,
`docs-show` and `docs-show-story`.

[`.storybook/pages/worker.ts`](../../pages/worker.ts) is the Pages worker:

- `/mcp` goes to the handler that `createStorybookMcpHandler` returns,
  created on the first `/mcp` request and reused for later ones;
- the handler's `manifestProvider` fetches `manifests/components.json`
  and `manifests/docs.json` from the same deployment through
  `env.ASSETS`, the Pages binding to the static files, and throws on a
  non-OK response;
- any other path goes to `env.ASSETS.fetch`, the static files. This is a
  fallback: `_routes.json` sends only `/mcp` to the worker.

The `build-storybook` script in `package.json` ends with
`yarn run build-storybook-worker`.
[`scripts/build-storybook-worker.ts`](../../../scripts/build-storybook-worker.ts)
bundles the worker into `dist/storybook/_worker.js` and writes
`_routes.json` with `include: ['/mcp']`, for Pages advanced mode. Pages
serves every other path as a static file without invoking the worker.
esbuild options: ESM, `platform: 'neutral'`, conditions `workerd` /
`worker` / `browser`, `node:*` external.

The worker is its own TypeScript project,
`.storybook/pages/tsconfig.json`, with `@cloudflare/workers-types`;
`./pages/**` is excluded from `.storybook/tsconfig.json`.

The Yarn patch
[`@storybook-mcp-npm-10.6.5-481bca2905.patch`](../../../.yarn/patches/@storybook-mcp-npm-10.6.5-481bca2905.patch)
deletes the banner from `dist/index.js`: the imports of `node:url`,
`node:path` and `node:module` and the `__filename`, `__dirname` and
`require` lines. `package.json` wires it as a `patch:` devDependency. No
other package in `yarn.lock` depends on `@storybook/mcp`, so no
`resolutions` entry is needed, and the addon on the dev server is not
affected. `@storybook/mcp` is pinned to `10.6.5`, the version `storybook`
(`~10.6.5`) resolves to now; nothing checks that the two versions match.
`@cloudflare/workers-types` is a devDependency.

The Storybook Pages project needs the `nodejs_compat` compatibility flag
in Production and Preview. It is a setting of the Pages project, outside
the repo. Without it the Storybook deployment fails to publish.

How to connect the endpoint and check it locally:
[Remote MCP endpoint](../../README.md#remote-mcp-endpoint).

## Consequences

### Pros:

- Agents read component docs from the published Storybook, without a
  local Storybook; preview deployments get the endpoint too.
- The worker reads the manifest of its own deployment, so the endpoint
  serves the docs of that build, and it builds no manifest of its own.
- Static traffic does not invoke the worker: `_routes.json` sends only
  `/mcp` to it, and Pages serves every other path as a static file.

### Cons:

- A patched `dist` file tied to `@storybook/mcp` `10.6.5`: bump the package
  with `storybook` and re-check the patch. A lockfile refresh can install a
  newer `storybook` (`~10.6.5`), and nothing checks that the two match.
- A required setting lives in the Storybook Pages project, not in the repo;
  without `nodejs_compat` the Storybook deployment fails to publish.
- The endpoint is public, without authentication or rate limit. Each
  `/mcp` request counts against the Workers request quota of the
  Cloudflare account; what happens at the limit depends on its plan.
- Docs tools only: none of the other dev server tools
  (`stories-preview`, `get-storybook-story-instructions`,
  `stories-changed`, `stories-find-by-component`).
- GitHub CI only lints the worker: it neither builds it nor type-checks
  `.storybook/pages/tsconfig.json`, and a worker that fails at runtime
  shows up only on a request to `/mcp`.
- More to maintain: an extra build step and its script, a separate
  TypeScript project and `@cloudflare/workers-types`.
