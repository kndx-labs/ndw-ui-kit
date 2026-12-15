# 003 Remote docs MCP endpoint on Cloudflare Pages

- Status: Accepted
- Date: 2026-12-03

## Context and Problem Statement

MCP server of `@storybook/addon-mcp` (MCP, Model Context Protocol, lets
AI agents call tools) runs only on dev server (`yarn storybook`). Static
build and published Storybook serve files only, so agent needs running
local Storybook of kit repository. Goal: agents read kit component docs
from published Storybook, without local Storybook.

Published Storybook is Cloudflare Pages project (Storybook Pages project
below). Serving MCP from it needs server-side `/mcp` endpoint there.
Endpoint can read manifests that static build already contains:
`manifests/components.json`, built by kit's own preset in
`.storybook/addons/angular-manifest/`, and `manifests/docs.json`,
manifest of MDX docs pages. `@storybook/mcp` is separate package with
addon's docs tools (`docs-list`, `docs-show`, `docs-show-story`);
it exports `createStorybookMcpHandler`, request handler that runs outside
Storybook. Addon does not depend on `@storybook/mcp`:
addon's own bundle contains same tools.

Server code on Pages runs as worker in workerd, Cloudflare Workers
runtime, not in Node. Node built-ins (`node:*` imports) available only
through compatibility flag, Cloudflare runtime switch such as
`nodejs_compat`. Two constraints follow:

- `@storybook/mcp@10.6.5` starts `dist/index.js` with CommonJS (CJS)
  compatibility banner that calls `fileURLToPath(import.meta.url)` at
  import time. In workerd `import.meta.url` is `undefined`, so
  worker fails to load.
- `tmcp`, dependency of `@storybook/mcp`, imports `node:async_hooks`, so
  worker needs `nodejs_compat` compatibility flag.

## Considered Options

Decision answers three questions: where MCP runs, how worker avoids load
failure, and where `nodejs_compat` is set.

Where MCP runs:

1. **Keep MCP on the dev server only.** Rejected: does not meet goal.
2. **A worker in the Storybook Pages project, Pages advanced mode.** In
   advanced mode `_worker.js` file in build output handles server-side
   requests; `_routes.json` lists paths that invoke it. Accepted: published
   Storybook serves `/mcp` itself, every other path stays static file.

How the worker avoids the load failure:

3. **`@storybook/mcp` as published.** Rejected: worker fails to
   load (first constraint above).
4. **A Yarn patch that deletes the banner from `dist/index.js`.**
   Accepted: without banner, worker loads in workerd.

Where `nodejs_compat` is set:

5. **A root `wrangler.toml`**, Cloudflare config file, in repo. Rejected:
   would also apply to playground (other Pages project built from this
   repository). Pages `wrangler.toml` sets build output directory and
   compatibility flags of project that reads it, so
   playground would get Storybook settings.
6. **A setting of the Storybook Pages project**, outside repo.
   Accepted: applies to Storybook Pages project only.

## Decision Outcome

Options 2, 4 and 6 were chosen. Published Storybook deployments
expose docs-only MCP endpoint at `<deployment-url>/mcp` with tools
`docs-list`, `docs-show` and `docs-show-story`.

[`.storybook/pages/worker.ts`](../../pages/worker.ts) is Pages worker:

- `/mcp` goes to handler that `createStorybookMcpHandler` returns,
  created on first `/mcp` request, reused for later ones;
- handler's `manifestProvider` fetches `manifests/components.json` and
  `manifests/docs.json` from same deployment through `env.ASSETS` (Pages
  binding to static files), and throws on non-OK response;
- any other path goes to `env.ASSETS.fetch`, static files, as fallback:
  `_routes.json` sends only `/mcp` to worker.

`build-storybook` script in `package.json` runs
`yarn run build-storybook-worker` as last step.
[`scripts/build-storybook-worker.ts`](../../../scripts/build-storybook-worker.ts)
bundles worker into `dist/storybook/_worker.js` with esbuild (ESM,
`platform: 'neutral'`, conditions `workerd` / `worker` / `browser`,
`node:*` external) and writes `_routes.json` with `include: ['/mcp']`,
for Pages advanced mode.

Worker is its own TypeScript project,
`.storybook/pages/tsconfig.json`, with `@cloudflare/workers-types`;
`./pages/**` is excluded from `.storybook/tsconfig.json`.

`dist/index.js` banner deleted by Yarn patch
[`@storybook-mcp-npm-10.6.5-481bca2905.patch`](../../../.yarn/patches/@storybook-mcp-npm-10.6.5-481bca2905.patch):
imports of `node:url`, `node:path` and `node:module`, plus `__filename`,
`__dirname` and `require` lines. `package.json` wires patch as `patch:`
devDependency. No other package in `yarn.lock` depends on
`@storybook/mcp`, so no `resolutions` entry needed, and addon on dev
server not affected. `@storybook/mcp` pinned to `10.6.5`, version that
`storybook` (`~10.6.5`) resolves to now; nothing checks that both
versions match. `@cloudflare/workers-types` is devDependency.

Storybook Pages project needs `nodejs_compat` compatibility flag in
Production and Preview. Flag is setting of Pages project, outside repo.
Without it, Storybook deployment fails to publish.

How to connect endpoint and check it locally:
[Remote MCP endpoint](../../README.md#remote-mcp-endpoint).

## Consequences

### Pros:

- Agents read component docs from published Storybook, without local
  Storybook; preview deployments get endpoint too.
- Worker reads manifests of its own deployment, builds none itself, so
  endpoint serves docs of that build.
- Static traffic does not invoke worker: `_routes.json` sends only `/mcp`
  to it, and Pages serves every other path as static file.

### Cons:

- Patched `dist` file tied to `@storybook/mcp` `10.6.5`: bump package with
  `storybook` and re-check patch. Lockfile refresh can install newer
  `storybook` (`~10.6.5`), and nothing checks that both match.
- Required setting lives in Storybook Pages project, not in repo; without
  `nodejs_compat`, Storybook deployment fails to publish.
- Endpoint public, without authentication or rate limit. Each `/mcp`
  request counts against Workers request quota of Cloudflare account;
  what happens at limit depends on its plan.
- Docs tools only: other dev server tools, such as `stories-preview`
  and `get-storybook-story-instructions`, not served.
- GitHub CI only lints worker: neither builds it nor type-checks
  `.storybook/pages/tsconfig.json`, and worker that fails at runtime
  shows up only on request to `/mcp`.
- More to maintain: extra build step and its script, separate
  TypeScript project and `@cloudflare/workers-types`.
