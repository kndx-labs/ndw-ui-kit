import {defineConfig, devices} from '@playwright/test';

// Component tests: how the ndw4 autotests (ndw4-pwt) want to find and drive ndw-ui-kit components.
// They run against the playground, see docs/testing/ndw4-autotests/README.md.
const port = Number(process.env.PLAYGROUND_PORT ?? 4200);

export default defineConfig({
  testDir: './components',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: 0,
  reporter: [['list'], ['html', {open: 'never', outputFolder: 'report'}]],
  outputDir: 'test-results',
  use: {
    baseURL: `http://localhost:${port}`,
    trace: 'retain-on-failure',
    // A control that can't be clicked should fail with Playwright's reason, not with the test timeout
    actionTimeout: 10_000,
    // As in ndw4-pwt: getByTestId() finds data-qa-id
    testIdAttribute: 'data-qa-id',
  },
  projects: [
    {name: 'desktop', use: {...devices['Desktop Chrome']}},
    // ndw4 is tested at 320 px too: the smallest width it supports
    {name: 'mobile', use: {...devices['Galaxy S9+'], viewport: {width: 320, height: 658}}},
  ],
  webServer: {
    // Through Corepack: the project pins Yarn 4, a global Yarn 1 can't run it
    command: `corepack yarn start --port ${port}`,
    url: `http://localhost:${port}`,
    reuseExistingServer: true,
    timeout: 180_000,
    cwd: '..',
  },
});
