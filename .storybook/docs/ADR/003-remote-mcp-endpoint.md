# 003 Remote docs MCP endpoint on Cloudflare Pages

- Status: Accepted
- Date: 2026-12-03

## Context and Problem Statement

MCP server of `@storybook/addon-mcp` runs only on dev server, so agents
need local Storybook. Goal: agents read kit component docs from Storybook
published as Cloudflare Pages project (Storybook Pages project below).

That needs server-side `/mcp` endpoint. Pages server code runs in
workerd, not Node: CommonJS banner of `@storybook/mcp` fails at import
there, and its dependency needs `nodejs_compat` compatibility flag.

## Considered Options

Decision answers three questions: where MCP runs, how worker avoids load
failure, and where `nodejs_compat` is set.

Where MCP runs:

1. **Keep MCP on the dev server only.** Rejected: does not meet goal.
2. **A worker in the Storybook Pages project, Pages advanced mode.**
   Accepted: published Storybook serves `/mcp`; other paths stay static.

How the worker avoids the load failure:

3. **`@storybook/mcp` as published.** Rejected: worker fails to load.
4. **A Yarn patch that deletes the banner from `dist/index.js`.**
   Accepted: without banner, worker loads in workerd.

Where `nodejs_compat` is set:

5. **A root `wrangler.toml`**, Cloudflare config file, in repo.
   Rejected: would also apply to playground, other Pages project.
6. **A setting of the Storybook Pages project**, outside repo.
   Accepted: applies to Storybook Pages project only.

## Decision Outcome

Options 2, 4 and 6 were chosen. Published Storybook deployments expose
docs-only MCP endpoint at `<deployment-url>/mcp`. Storybook Pages project
needs `nodejs_compat` in Production and Preview, or deployment fails to
publish. How to connect and check locally:
[Remote MCP endpoint](../../README.md#remote-mcp-endpoint).

## Consequences

### Pros:

- Agents read docs from published Storybook; preview deployments too.
- Endpoint serves docs of its own build; worker builds no manifests.
- Static traffic does not invoke worker.

### Cons:

- Patch tied to `@storybook/mcp` `10.6.5`; nothing checks that
  `storybook` stays on same version.
- Required `nodejs_compat` setting lives outside repo.
- Endpoint public, no authentication or rate limit; requests count
  against Cloudflare Workers quota.
- Docs tools only; other dev server tools not served.
- GitHub CI neither builds nor type-checks worker; runtime failure shows
  only on `/mcp` request.
- More to maintain: extra build step, separate TypeScript project.
