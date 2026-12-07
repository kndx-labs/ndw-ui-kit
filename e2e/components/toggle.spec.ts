import {expect, test} from '@playwright/test';
import {example, openShowcase} from '../showcase';

// UI tests turn connections, servers, rules and cards on and off by role 'switch' and its label (check() /
// uncheck() of the UI tests), some by row: row.getByRole('switch'). A few still use .ndw-toggle__toggle-bar and
// .ndw-toggle__label. ndw-toggle also has a role="status" label next to the switch (On/Off) that tests read with
// toHaveAccessibleName. What we want: the switch named by its label alone, its state from aria-checked.

test.beforeEach(async ({page}) => {
  await openShowcase(page, 'ndwu-toggle');
});

// UI tests: 25 tests turn a switch on and off, e.g.
//   firewall.spec.ts: Firewall ${profile.tab} › Single rule: values, enable from the table, delete › Add single rule, …
//   static-routes.spec.ts: IPv6 routes › Edit route
//   4-wisp.spec.ts: Wireless connection Settings › WPS
test('Switch is turned on and off by its label', async ({page}) => {
  const notifications = example(page, 'Default (Size XL)').getByRole('switch', {name: 'Enable notifications'});

  await notifications.setChecked(true);
  await expect(notifications).toBeChecked();
  await notifications.setChecked(false);
  await expect(notifications).not.toBeChecked();
});

// UI tests: 26 tests find a switch without a label inside its row or card, e.g.
//   firewall.spec.ts: Firewall ${profile.tab} › Single rule: values, enable from the table, delete › Add single rule, …
//   static-routes.spec.ts: IPv6 routes › Create default IPv6 route
//   esim.spec.ts: Esim › Validation
test('Switch without a visible label still has a name', async ({page}) => {
  // Switches in table rows and cards have no visible label: the UI tests find them as row.getByRole('switch')
  await expect(example(page, 'Without Label').getByRole('switch')).not.toHaveAccessibleName('');
});

// UI tests: 33 tests check the state of a switch, e.g.
//   firewall.spec.ts: Firewall ${profile.tab} › Single rule: values, enable from the table, delete › Add single rule, …
//   static-routes.spec.ts: IPv6 routes › Create default IPv6 route
//   4-wisp.spec.ts: WISP › WISP mode
test('Checked and disabled states are exposed', async ({page}) => {
  await expect(example(page, 'Checked').getByRole('switch', {name: 'Dark mode enabled'})).toBeChecked();

  const disabled = example(page, 'Disabled').getByRole('switch', {name: 'Disabled checked toggle'});

  await expect(disabled).toBeDisabled();
  await expect(disabled).toBeChecked();
});

// UI tests: 21 tests find a checkbox or a switch by its label with getByLabel(), e.g.
//   static-routes.spec.ts: IPv4 - Field validation › Route to host
//   1-connection-policies.spec.ts: Connection Policies › Add/remove/edit policy
//   2-data-usage-and-limit.spec.ts: Mobile traffic › Field validation
test('External label names the switch', async ({page}) => {
  await expect(example(page, 'External label').getByRole('switch', {name: 'Auto-save', exact: true})).toHaveCount(1);
});
