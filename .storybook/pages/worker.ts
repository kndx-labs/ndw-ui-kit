// Serves Storybook documentation over MCP from this deployment's static manifests.
// This Pages advanced-mode worker is bundled by the build and requires nodejs_compat.
// The yarn patch removes a CJS banner that reads import.meta.url, undefined in workerd.
// @storybook/mcp exposes documentation tools only.
import {createStorybookMcpHandler} from '@storybook/mcp';

interface Env {
  ASSETS: Fetcher;
}

let handler: Awaited<ReturnType<typeof createStorybookMcpHandler>> | undefined;

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (new URL(request.url).pathname !== '/mcp') {
      return env.ASSETS.fetch(request);
    }

    handler ??= await createStorybookMcpHandler({
      manifestProvider: async (manifestRequest, path) => {
        const url = new URL(path.replace(/^\.\//, '/'), manifestRequest?.url ?? request.url);
        const response = await env.ASSETS.fetch(url);

        if (!response.ok) {
          throw new Error(`${path}: ${response.status}`);
        }

        return response.text();
      },
    });

    return handler(request);
  },
} satisfies ExportedHandler<Env>;
