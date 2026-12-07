import {type Locator, type Page, expect, test} from '@playwright/test';
import {openShowcase} from '../showcase';

// Tables are the second most used component of ndw4 autotests: rows by role 'row' filtered by text, cells by index,
// column headers by name. ndw4-pwt toBeSortableBy() clicks a column header and reads the cells to check the order;
// toHaveRowActions() selects rows with the row checkboxes (data-qa-id "-element-checkbox"), selects all
// ("-select-all-checkbox") and deletes a row. Row switches and buttons are found inside the row.
// What we want: the same roles, named row checkboxes and buttons, the sort order from aria-sort.

// The table page has no h4 examples: each demo is a section under an h3, the full one is shown twice (light and dark)
function demo(page: Page, heading = 'Table with all features'): Locator {
  return page.locator('section').filter({has: page.getByRole('heading', {name: heading, exact: true, level: 3})});
}

test.beforeEach(async ({page}) => {
  await openShowcase(page, 'ndwu-table');
});

// ndw4-pwt: 30 tests find a row by its text and read its cells, e.g.
//   firewall.spec.ts: Firewall ${profile.tab} › Many rules: details, move and copy, drag and drop, selection › Add man…
//   static-routes.spec.ts: IPv6 routes › Create IPv6 route to node
//   wireless-acl.spec.ts: ACL mode › Table header checkbox
test('Row is found by its text and its cells by role', async ({page}) => {
  const row = demo(page).getByRole('row')
    .filter({hasText: 'Keenetic-8700'});

  await expect(row).toHaveCount(1);
  await expect(row.getByRole('cell').filter({hasText: '192.168.1.2'})).toBeVisible();
  await expect(demo(page).getByRole('columnheader', {name: 'IP Address', exact: true})).toBeVisible();
  // ndw4-pwt finds sortable columns by their title too: the header controls must not add to its name
  await expect(demo(page).getByRole('columnheader', {name: 'Network SSID', exact: true})).toBeVisible();
});

// ndw4-pwt: 16 tests select table rows with their checkboxes, e.g.
//   firewall.spec.ts: Firewall ${profile.tab} › Many rules: details, move and copy, drag and drop, selection › Row sel…
//   static-routes.spec.ts: IPv4 - Add routes, sorting › Row selection: select one, select all, delete selected
//   download-station.spec.ts: Download station › Download station @storage › Save ports without user access
test('Row checkboxes and the Select all checkbox are named', async ({page}) => {
  const header = demo(page).getByRole('row')
    .first();

  await expect(header.getByRole('checkbox')).not.toHaveAccessibleName('');
  await expect(
    demo(page).getByRole('row')
      .filter({hasText: 'Keenetic-8700'})
      .getByRole('checkbox'),
  ).not.toHaveAccessibleName('');
});

// ndw4-pwt: 6 tests select all rows of a table, e.g.
//   firewall.spec.ts: Firewall ${profile.tab} › Many rules: details, move and copy, drag and drop, selection › Row sel…
//   static-routes.spec.ts: IPv4 - Add routes, sorting › Row selection: select one, select all, delete selected
//   wifi-system.spec.ts: Wi-Fi system › Check acquired extender
test('Select all checks every row and a deselected row clears it', async ({page}) => {
  const rows = demo(page)
    .getByRole('row')
    .filter({has: page.getByRole('cell')});
  const selectAll = demo(page).getByRole('row')
    .first()
    .getByRole('checkbox');
  const rowCheckbox = rows.filter({hasText: 'Keenetic-8700'}).getByRole('checkbox');

  await selectAll.setChecked(true);

  for (const checkbox of await rows.getByRole('checkbox').all()) {
    await expect(checkbox).toBeChecked();
  }

  await expect(demo(page).getByRole('button', {name: 'Delete selected'})).toBeEnabled();

  await rowCheckbox.setChecked(false);
  await expect(selectAll).not.toBeChecked();
  await rowCheckbox.setChecked(true);
  await expect(selectAll).toBeChecked();

  await selectAll.setChecked(false);
  await expect(rows.getByRole('checkbox').and(page.locator(':checked'))).toHaveCount(0);
  await expect(demo(page).getByRole('button', {name: 'Delete selected'})).toBeDisabled();
});

// ndw4-pwt: 6 tests turn a row on and off with its switch, e.g.
//   firewall.spec.ts: Firewall ${profile.tab} › Single rule: values, enable from the table, delete › Add single rule, …
//   static-routes.spec.ts: IPv6 routes › Create default IPv6 route
//   system-security.spec.ts: System Security settings › Authentication Security › Protocol rows follow the installed c…
test('Row switch is named', async ({page}) => {
  await expect(
    demo(page).getByRole('row')
      .filter({hasText: 'Keenetic-8700'})
      .getByRole('switch'),
  ).not.toHaveAccessibleName('');
});

// ndw4-pwt: 8 tests click a button of a row, e.g.
//   system-settings-files.spec.ts: System settings: Files › Default state
//   system-settings-readonly-user.spec.ts: System settings: read-only user › Files: startup-config, firmware and backu…
//   phonebook-and-call-filter.spec.ts: Incoming call filter › Add numbers to the blacklist
test('Row buttons are named after the row', async ({page}) => {
  const row = demo(page).getByRole('row')
    .filter({hasText: 'Keenetic-8700'});

  await expect(row.getByRole('button', {name: 'Delete Keenetic-8700'})).toBeVisible();
  await expect(row.getByRole('button', {name: 'More actions for Keenetic-8700'})).toBeVisible();
});

// ndw4-pwt: 15 tests sort a table with toBeSortableBy(), e.g.
//   static-routes.spec.ts: IPv4 - Add routes, sorting › User table sorting
//   wireless-acl.spec.ts: Add clients, field validation, sorting › Sorting
//   4-wisp.spec.ts: Wireless connection Settings › Sorting
test('Sorting by a column is exposed with aria-sort', async ({page}) => {
  const band = demo(page).getByRole('columnheader', {name: 'Band'});

  await band.getByRole('button', {name: 'Band'}).click();
  await expect(band).toHaveAttribute('aria-sort', 'ascending');
  await band.getByRole('button', {name: 'Band'}).click();
  await expect(band).toHaveAttribute('aria-sort', 'descending');
});

// ndw4-pwt: 9 tests delete table rows, e.g.
//   firewall.spec.ts: Firewall ${profile.tab} › Many rules: details, move and copy, drag and drop, selection › Row sel…
//   static-routes.spec.ts: IPv4 - Add routes, sorting › Row selection: select one, select all, delete selected
//   wireguard-vpn-server.spec.ts: Apps WireGuard VPN server › Check address field and delete peers
test('Deleting a row removes only that row', async ({page}) => {
  // The table is paged: the next row moves up, so the other rows are checked by name, not by count
  const rows = demo(page)
    .getByRole('row')
    .filter({has: page.getByRole('cell')});

  await rows.filter({hasText: 'Keenetic-8700'}).getByRole('button', {name: 'Delete Keenetic-8700'})
    .click();

  const confirm = page.getByRole('dialog').getByRole('button', {name: /Delete|Confirm/});

  if (await confirm.isVisible()) {
    await confirm.click();
  }

  await expect(rows.filter({hasText: 'Keenetic-8700'})).toHaveCount(0);
  await expect(rows.filter({has: page.getByText('Keenetic-9067', {exact: true})})).toHaveCount(1);
});
