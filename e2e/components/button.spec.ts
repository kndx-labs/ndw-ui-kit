import {expect, test} from '@playwright/test';
import {example, openShowcase} from '../showcase';

// Buttons are the most used locator of ndw4 autotests: role 'button' and the name from the device dictionary
// (Save, Cancel, Confirm, Delete...), with toBeEnabled/toBeDisabled to check that a form can be saved. Icon-only
// buttons are found by their icon today: [icon="close-tab"], .svg-delete-dims, .svg-pencil-dims,
// .svg-three-dots-dims, and the copy button by the href of its sprite icon. What we want: every button named.

// ndw4-pwt: 66 tests check that a button is enabled or disabled, e.g.
//   firewall.spec.ts: Firewall: read-only user › Rule dialog can't save or delete
//   static-routes.spec.ts: IPv4 - Field validation › Route to host
//   wireless-acl.spec.ts: Add clients, field validation, sorting › New client with same host name or MAC address canno…
test('Button is found by its name and can be disabled', async ({page}) => {
  await openShowcase(page, 'ndwu-button');

  await expect(example(page, 'Button Types').getByRole('button', {name: 'Primary', exact: true})).toBeEnabled();
  await expect(
    example(page, 'Disabled State').getByRole('button', {name: 'Primary Disabled', exact: true}),
  ).toBeDisabled();
});

// ndw4-pwt: 117 tests find a button by its exact name, e.g.
//   firewall.spec.ts: Firewall ${profile.tab} › Single rule: values, enable from the table, delete › Add single rule, …
//   static-routes.spec.ts: IPv4 - Add routes, sorting › Save routes of '${interfaces.guest}' interface to file
//   1-connection-policies.spec.ts: Connection Policies › Add policy form validation
test('Button with an icon is named by its text only', async ({page}) => {
  await openShowcase(page, 'ndwu-button');

  await expect(example(page, 'With icon').getByRole('button', {name: 'Primary', exact: true})).toBeVisible();
});

// ndw4-pwt: 59 tests click an icon button found by CSS or position, because it has no name, e.g.
//   static-routes.spec.ts: DNS-Based Routes: Domain Name Lists › Create list with domain name which exceeds ${c.DOMAIN…
//   1-connection-policies.spec.ts: Connection Policies › Add/remove/edit policy
//   2-data-usage-and-limit.spec.ts: Mobile traffic › Field validation
test('Icon-only buttons have accessible names', async ({page}) => {
  await openShowcase(page, 'ndwu-icon-button');

  const buttons = example(page, 'Variants').getByRole('button');

  await expect(buttons.first()).toBeVisible();

  for (const button of await buttons.all()) {
    await expect(button).not.toHaveAccessibleName('');
  }
});
