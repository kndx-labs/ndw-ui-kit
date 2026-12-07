import {expect, test} from '@playwright/test';
import {example, openShowcase} from '../showcase';

// UI tests check and uncheck boxes by role 'checkbox' and the label from the device dictionary, through the
// check()/uncheck() helpers of the UI tests (setChecked with retries), and assert toBeChecked/toBeDisabled. Row
// checkboxes of tables are found by data-qa-id "-element-checkbox" / "-select-all-checkbox" today (see table.spec.ts).
// What we want: the label alone as the name (secondary text as the description), so that an exact match works.

test.beforeEach(async ({page}) => {
  await openShowcase(page, 'ndwu-checkbox');
});

// UI tests: 47 tests check and uncheck a checkbox, e.g.
//   firewall.spec.ts: Firewall ${profile.tab} › Many rules: details, move and copy, drag and drop, selection › Switchi…
//   wireless-acl.spec.ts: ACL mode › Table header checkbox
//   2-data-usage-and-limit.spec.ts: Mobile traffic › Unset values and save
test('Checkbox is checked and unchecked by its label', async ({page}) => {
  const terms = example(page, 'Default (Size XL)').getByRole('checkbox', {name: 'Accept terms and conditions'});

  await terms.setChecked(true);
  await expect(terms).toBeChecked();
  await terms.setChecked(false);
  await expect(terms).not.toBeChecked();
});

// UI tests: 21 tests find a checkbox or a switch by its label with getByLabel(), e.g.
//   static-routes.spec.ts: IPv4 - Field validation › Route to host
//   1-connection-policies.spec.ts: Connection Policies › Add/remove/edit policy
//   2-data-usage-and-limit.spec.ts: Mobile traffic › Field validation
test('Clicking the label toggles the checkbox', async ({page}) => {
  const section = example(page, 'Default (Size XL)');
  const terms = section.getByRole('checkbox', {name: 'Accept terms and conditions'});

  await section.getByText('Accept terms and conditions', {exact: true}).click();
  await expect(terms).toBeChecked();
});

// UI tests: 4 tests find a checkbox by its exact label, e.g.
//   system-settings-general.spec.ts: System settings: General › Default state
//   segments.spec.ts: Captive Portal › Default state
//   access-points.spec.ts: Wi-Fi Networks - add, edit and delete wireless network › AES-GCM-256 is cleared for non WPA…
test('Name is the label, the secondary text is the description', async ({page}) => {
  const terms = example(page, 'Default (Size XL)').getByRole('checkbox', {
    name: 'Accept terms and conditions',
    exact: true,
  });

  await expect(terms).toBeVisible();
  await expect(terms).toHaveAccessibleDescription('By checking this box, you agree to our terms of service');
});

// UI tests: 49 tests check the state of a checkbox, e.g.
//   firewall.spec.ts: Firewall ${profile.tab} › Single rule: values, enable from the table, delete › Add single rule, …
//   wireless-acl.spec.ts: ACL mode › Table header checkbox
//   4-wisp.spec.ts: IPv4 Settings
test('Checked and disabled states are exposed', async ({page}) => {
  await expect(example(page, 'Checked').getByRole('checkbox', {name: 'Newsletter subscription'})).toBeChecked();

  const disabled = example(page, 'Disabled');

  await expect(disabled.getByRole('checkbox', {name: 'Disabled checked checkbox'})).toBeDisabled();
  await expect(disabled.getByRole('checkbox', {name: 'Disabled checked checkbox'})).toBeChecked();
});

// UI tests: 8 tests select all with a parent checkbox, e.g.
//   firewall.spec.ts: Firewall ${profile.tab} › Many rules: details, move and copy, drag and drop, selection › Row sel…
//   static-routes.spec.ts: IPv4 - Add routes, sorting › Row selection: select one, select all, delete selected
//   wifi-system.spec.ts: Wi-Fi system › Check acquired extender
test('Parent checkbox checks its children and shows a partial selection', async ({page}) => {
  // Same behaviour as the 'Select all' box of a table (the UI tests' toHaveRowActions)
  const section = example(page, 'Two-layer checkboxes');
  const parent = section.getByRole('checkbox', {name: 'Parent task'});
  const children = section.getByRole('checkbox', {name: /Child task/});

  await parent.setChecked(true);

  for (const child of await children.all()) {
    await expect(child).toBeChecked();
  }

  await children.first().setChecked(false);
  await expect(parent).toBeChecked({indeterminate: true});

  // A click on a partly selected parent selects everything, the next one clears everything
  await parent.click();

  for (const child of await children.all()) {
    await expect(child).toBeChecked();
  }

  await parent.click();

  for (const child of await children.all()) {
    await expect(child).not.toBeChecked();
  }
});
