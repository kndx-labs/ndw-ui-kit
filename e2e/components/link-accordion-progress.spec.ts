import {expect, test} from '@playwright/test';
import {example, openShowcase} from '../showcase';

// Links: ndw4 autotests find them by role 'link' and the name, or by .ndw-link / .ndw-router-link, and check where
// they lead with toHaveAttribute('href', ...). A disabled link is checked by the absence of href and the class
// ndw-link--disabled. Expansion blocks (.ndw-expansion-block__header) are opened by a click on the header.
// Progress bars are read by .ndw-progressbar__bar-container and .ndw-progress-circle__status.

// ndw4-pwt: 18 tests check where a link leads, e.g.
//   wireless-acl.spec.ts: Active segments tabs, BridgeX URLs, client lists URL
//   download-station.spec.ts: Download station as user › Download station as user without administrator rights @storage
//   system-settings-legal.spec.ts: System settings: Legal
test('Router link is found by its name and leads to its route', async ({page}) => {
  await openShowcase(page, 'ndwu-link');

  await expect(example(page, 'Router links').getByRole('link', {name: 'Go to Button'})).toHaveAttribute(
    'href',
    '/component/ndwu-button',
  );
});

// ndw4-pwt: 6 tests open an expansion block, e.g.
//   dsl.spec.ts: DSL › ISP Requirements and ISP Provisioning validation
//   ethernet-cable.spec.ts: Import PPPoE settings from previous router
//   diagnostics-general.spec.ts: General › Default state
test('Accordion item is a named button that expands its region', async ({page}) => {
  await openShowcase(page, 'ndwu-accordion');

  const section = example(page, 'Single (default)');
  const backups = section.getByRole('button', {name: 'Backups', exact: true});

  await expect(backups).toHaveAttribute('aria-expanded', 'false');
  await backups.click();
  await expect(backups).toHaveAttribute('aria-expanded', 'true');
  await expect(section.getByRole('region', {name: 'Backups'})).toBeVisible();
});

// ndw4-pwt: 3 tests read a progress bar, e.g.
//   4-wisp.spec.ts: Wireless connection Settings › WPS
//   esim.spec.ts: Esim › Launch and stop profile installation
//   dashboard.spec.ts: My Network and Wi-Fi › Qr Code Home section
test('Progress bar is named and exposes its value', async ({page}) => {
  await openShowcase(page, 'ndwu-progress-bar');

  const bar = example(page, 'Sizes').getByRole('progressbar')
    .first();

  await expect(bar).not.toHaveAccessibleName('');
  await expect(bar).toHaveAttribute('aria-valuenow', /\d+/);
});
