import {expect, test} from '@playwright/test';
import {example, openShowcase} from '../showcase';

// ndw4 autotests scope most locators to a dialog, but find it by CSS today: .dialog-content, .ndw-dialog-container,
// .ndw-dialog-confirm, page-specific classes like .access-point-editor-dialog, and close it with
// .dialog-content__top__close or Escape. What we want: role 'dialog' named by its title, a named Close button.

test.beforeEach(async ({page}) => {
  await openShowcase(page, 'ndwu-dialog');
});

// ndw4-pwt: 13 tests close a dialog with its close button, e.g.
//   system-settings-mode.spec.ts: System settings: operating mode dialog › Another mode without saving leaves the devi…
//   client-lists.spec.ts: Client details › Client details › Wake on LAN
//   segments.spec.ts: Captive Portal: custom profile › Captive Portal: custom profile in a new segment › Custom profil…
test('Dialog is named by its title and closed by its Close button', async ({page}) => {
  await example(page, 'Alert / Confirm dialog').getByRole('button', {name: 'Show Alert'})
    .click();

  const dialog = page.getByRole('dialog', {name: 'Operation Successful'});

  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', {name: 'Close', exact: true}).click();
  await expect(dialog).toBeHidden();
});

// ndw4-pwt: 4 tests close a dialog with Escape, e.g.
//   firewall.spec.ts: Firewall ${profile.tab} › Single rule: values, enable from the table, delete › Add single rule, …
//   personal-cloud.spec.ts: Personal Cloud @storage › Save ports and anonymous access
//   client-lists.spec.ts: Add clients › Field validation
test('Escape closes the dialog', async ({page}) => {
  await example(page, 'Alert / Confirm dialog').getByRole('button', {name: 'Show Alert'})
    .click();

  const dialog = page.getByRole('dialog', {name: 'Operation Successful'});

  await expect(dialog).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
});

// ndw4-pwt: 59 tests confirm or cancel in a dialog, e.g.
//   firewall.spec.ts: Firewall ${profile.tab} › Single rule: values, enable from the table, delete › Add single rule, …
//   static-routes.spec.ts: IPv4 - Add routes, sorting › Row selection: select one, select all, delete selected
//   1-connection-policies.spec.ts: Connection Policies › Add clients to ${c.TEST_POLICY}
test('Confirmation dialog offers named buttons', async ({page}) => {
  await example(page, 'Alert / Confirm dialog').getByRole('button', {name: 'Delete Item (confirm)'})
    .click();

  const dialog = page.getByRole('dialog', {name: 'Delete Item'});

  await expect(dialog.getByRole('button', {name: 'Cancel', exact: true})).toBeVisible();
  await dialog.getByRole('button', {name: 'Delete', exact: true}).click();
  await expect(dialog).toBeHidden();
});

// ndw4-pwt: 33 tests fill fields inside a dialog, e.g.
//   firewall.spec.ts: Firewall ${profile.tab} › Default state and validation › Validation
//   static-routes.spec.ts: Connection policy selector › IPv4: route editor adds the route to the policy chosen in it
//   other-connections.spec.ts: Zerotier test › ZeroTier › Field validation
test('Fields of a form dialog are found inside the dialog', async ({page}) => {
  await example(page, 'Custom dialog with a form').getByRole('button', {name: 'Open Form Dialog'})
    .click();

  const dialog = page.getByRole('dialog');

  await expect(dialog).toHaveCount(1);
  await expect(dialog, 'Dialog should be named by its title').not.toHaveAccessibleName('');
  await expect(dialog.getByRole('textbox').first()).toBeVisible();
});
