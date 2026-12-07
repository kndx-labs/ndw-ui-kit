import {expect, test} from '@playwright/test';
import {example, openShowcase} from '../showcase';

// Text fields are what UI tests touch most: fill(), clear(), toHaveValue() and the validation matchers of
// UI tests (toBeRequiredField, toBeNumberRangeField, toBeIpv4Field, toHaveMaxLength...). Each matcher fills a value
// and reads the error under the field. Today the field is found by role 'textbox' and its label (or by getByLabel),
// and the error by data-qa-id="ndw-input-error__<control name>" or by the DOM path input/../../ndw-helper-message.
// What we want: the field by its label, the error as its accessible description, the state from aria-invalid and
// aria-required, and named buttons inside the field.

test.beforeEach(async ({page}) => {
  await openShowcase(page, 'ndwu-input');
});

// UI tests: 87 tests fill a text field found by its label, e.g.
//   static-routes.spec.ts: IPv4 - Field validation › Route to host
//   wireless-acl.spec.ts: Add clients, field validation, sorting › Add new client (${JSON.stringify(clients.first)})
//   1-connection-policies.spec.ts: Connection Policies › Add policy form validation
test('Text field is a textbox named by its label and takes a value', async ({page}) => {
  const email = example(page, 'Default (Size XL)').getByRole('textbox', {name: 'Email Address', exact: true});

  await email.fill('user@example.com');
  await expect(email).toHaveValue('user@example.com');
  await email.clear();
  await expect(email).toHaveValue('');
  await expect(email).toBeEditable();
});

// UI tests: 73 tests read the error of a text field, e.g.
//   firewall.spec.ts: Firewall ${profile.tab} › Default state and validation › Validation
//   static-routes.spec.ts: IPv4 - Field validation › Route to host
//   wireless-acl.spec.ts: Add clients, field validation, sorting › 'Add client' popup field validation
test('Error of an invalid field is its accessible description', async ({page}) => {
  const field = example(page, 'Invalid').getByRole('textbox', {name: 'Invalid Input', exact: true});

  await expect(field).toHaveAttribute('aria-invalid', 'true');
  await expect(field).toHaveAccessibleDescription(/Only numbers and characters from Latin alphabet are allowed/);
});

// UI tests: 67 tests check that an error appears for a wrong value and goes away for a right one, e.g.
//   firewall.spec.ts: Firewall ${profile.tab} › Default state and validation › Validation
//   static-routes.spec.ts: IPv4 - Field validation › Route to host
//   wireless-acl.spec.ts: Add clients, field validation, sorting › 'Add client' popup field validation
test('Error appears and goes away as the value changes', async ({page}) => {
  // The pattern of every validation matcher of the UI tests: invalid value -> error text, valid value -> no error
  const field = example(page, 'Required Invalid').getByRole('textbox', {name: 'Required Field'});

  await expect(field).toHaveAccessibleDescription(/Enter a valid email address/);
  await field.fill('user@example.com');
  await expect(field).not.toHaveAttribute('aria-invalid', 'true');
  await expect(field).not.toHaveAccessibleDescription(/Enter a valid email address/);
  await field.fill('invalid@');
  await expect(field).toHaveAccessibleDescription(/Enter a valid email address/);
});

// UI tests: 63 tests check required text fields with toBeRequiredField(), e.g.
//   firewall.spec.ts: Firewall ${profile.tab} › Default state and validation › Validation: protocols
//   static-routes.spec.ts: IPv6 routes › Create default IPv6 route
//   wireless-acl.spec.ts: Add clients, field validation, sorting › 'Add client' popup field validation
test('Required field keeps its label as the name and is marked required', async ({page}) => {
  const field = example(page, 'Required').getByRole('textbox', {name: 'Required Field', exact: true});

  await expect(field).toBeVisible();
  await expect(field).toHaveAttribute('aria-required', 'true');
});

// UI tests: 9 tests click a button inside a field: copy, show password, e.g.
//   openconnect-vpn-server.spec.ts: OpenConnect VPN Server › Turn the server on
//   wireguard-vpn-server.spec.ts: Apps WireGuard VPN server › Set connection, add peer, check values everywhere
//   client-lists.spec.ts: Client details › Client details › IPv6 Tooltips
test('Buttons inside fields have accessible names', async ({page}) => {
  // The UI tests find them by icon today: [title="show-password"], .ndw-svg-icon.svg-close-dims, [icon="close-tab"]
  for (const heading of ['Invalid', 'Password', 'With Search Icon', 'With Clear Icon']) {
    const buttons = example(page, heading).getByRole('button');

    await expect(buttons.first()).toBeVisible();

    for (const button of await buttons.all()) {
      await expect(button, `Button in the '${heading}' example should be named`).not.toHaveAccessibleName('');
    }
  }
});
