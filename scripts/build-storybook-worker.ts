#!/usr/bin/env tsx
/**
 * build-storybook-worker.ts
 *
 * Bundles the Storybook Pages worker into the advanced-mode worker format
 * expected by Cloudflare Pages.
 *
 * Run after building Storybook:
 *   yarn run build-storybook-worker
 */

import {existsSync} from 'node:fs';
import {writeFile} from 'node:fs/promises';
import {build} from 'esbuild';
import {
  DIST_STORYBOOK_DIR,
  DIST_STORYBOOK_ROUTES_FILE,
  DIST_STORYBOOK_WORKER_FILE,
  STORYBOOK_WORKER_SRC_FILE,
} from './conf';

const main = async (): Promise<void> => {
  if (!existsSync(DIST_STORYBOOK_DIR)) {
    throw new Error(`Storybook output directory does not exist: ${DIST_STORYBOOK_DIR}`);
  }

  await build({
    entryPoints: [STORYBOOK_WORKER_SRC_FILE],
    bundle: true,
    format: 'esm',
    platform: 'neutral',
    target: 'es2022',
    mainFields: ['module', 'main'],
    conditions: ['workerd', 'worker', 'browser'],
    external: ['node:*'],
    outfile: DIST_STORYBOOK_WORKER_FILE,
  });

  await writeFile(
    DIST_STORYBOOK_ROUTES_FILE,
    `${JSON.stringify({version: 1, include: ['/mcp'], exclude: []}, null, 2)}\n`,
  );

  console.log('Done: build-storybook-worker');
};

main().catch((err: unknown) => {
  console.error('build-storybook-worker failed:', err);
  process.exit(1);
});
