import {expect, test} from '@playwright/test';
import {example, openShowcase} from '../showcase';

// UI tests switch tabs by role 'tab' and the name (the UI tests' Common.clickOnTab()) and check the active one by
// the CSS class ndw-tabs__tab--active; one test reads aria-selected. Adding a tab is .ndw-tabs__tab__add-icon.
// What we want: the selected tab from aria-selected, a disabled tab that can't be selected.

test.beforeEach(async ({page}) => {
  await openShowcase(page, 'ndwu-tabs');
});

// UI tests: 35 tests switch tabs by name, e.g.
//   firewall.spec.ts: Firewall ${profile.tab} › Single rule: values, enable from the table, delete › Add single rule, …
//   static-routes.spec.ts: Connection policy selector › IPv6: route editor preselects the policy selected on the page
//   1-connection-policies.spec.ts: Connection Policies › Policies sort
test('Tab is selected by a click on its name', async ({page}) => {
  const tablist = example(page, 'Default variant').getByRole('tablist')
    .first();
  const tab1 = tablist.getByRole('tab', {name: 'Tab 1', exact: true});

  await expect(tablist.getByRole('tab', {selected: true})).toHaveAccessibleName('Tab 2');
  await tab1.click();
  await expect(tab1).toHaveAttribute('aria-selected', 'true');
  await expect(tablist.getByRole('tab', {selected: true})).toHaveCount(1);
});

// UI tests: 5 tests check which tab is active, e.g.
//   wireless-acl.spec.ts: Active segments tabs, BridgeX URLs, client lists URL
//   system-settings-readonly-user.spec.ts: System settings: read-only user › Component options URL opens the General t…
//   access-points.spec.ts: Wi-Fi Networks - add, edit and delete wireless network › 'General Wi-Fi Settings' link
test('Disabled tab can not be selected', async ({page}) => {
  const tablist = example(page, 'Default variant').getByRole('tablist')
    .first();
  const tab3 = tablist.getByRole('tab', {name: 'Tab 3', exact: true});

  await expect(tab3).toBeDisabled();
  await tab3.click({force: true});
  await expect(tab3).not.toHaveAttribute('aria-selected', 'true');
});

// UI tests: 38 tests find a tab by its name, e.g.
//   firewall.spec.ts: Firewall ${profile.tab} › Single rule: values, enable from the table, delete › Add single rule, …
//   static-routes.spec.ts: Connection policy selector › IPv6: route editor preselects the policy selected on the page
//   wireless-acl.spec.ts: Active segments tabs, BridgeX URLs, client lists URL
test('Tab with a counter is named by its title only', async ({page}) => {
  // Tabs with counters in the web interface: segments, Wi-Fi networks. A counter in the name breaks
  // name: get(...), exact: true
  const tablist = example(page, 'Default variant').getByRole('tablist')
    .nth(1);

  await expect(tablist.getByRole('tab', {name: 'Tab 1', exact: true})).toBeVisible();
});
