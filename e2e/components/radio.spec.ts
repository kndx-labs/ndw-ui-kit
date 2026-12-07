import {expect, test} from '@playwright/test';
import {example, openShowcase} from '../showcase';

// ndw4 autotests pick radio buttons by role 'radio' and the label (check(), toBeChecked) and count the options of a
// group. Today a group is found by its Angular tag (ndw-radio-buttons, ndw-wifi-settings-radio) and the values are
// read from the native inputs. What we want: radios found and picked by name, the label alone as the name.

test.beforeEach(async ({page}) => {
  await openShowcase(page, 'ndwu-radio');
});

// ndw4-pwt: 8 tests pick a radio button, e.g.
//   1-connection-policies.spec.ts: Connection Policies › Add clients to ${c.TEST_POLICY}
//   wireguard-vpn-server.spec.ts: Apps WireGuard VPN server › Set connection, add peer, check values everywhere
//   diagnostics-general.spec.ts: General › Network connection test
test('Picking a radio button unchecks the other one', async ({page}) => {
  const section = example(page, 'Default (Size XL)');
  const first = section.getByRole('radio', {name: 'Option 1', exact: true});
  const second = section.getByRole('radio', {name: 'Option 2', exact: true});

  await first.check();
  await expect(first).toBeChecked();
  await second.check();
  await expect(second).toBeChecked();
  await expect(first).not.toBeChecked();
});

// ndw4-pwt: 8 tests find a radio button by its label, e.g.
//   1-connection-policies.spec.ts: Connection Policies › Add clients to ${c.TEST_POLICY}
//   wireguard-vpn-server.spec.ts: Apps WireGuard VPN server › Set connection, add peer, check values everywhere
//   diagnostics-general.spec.ts: General › Default state
test('Name is the label, the secondary text is the description', async ({page}) => {
  const radio = example(page, 'Size L').getByRole('radio', {name: 'Small option 1', exact: true});

  await expect(radio).toBeVisible();
  await expect(radio).toHaveAccessibleDescription('Additional text');
});

// ndw4-pwt: 4 tests check the state of a radio button, e.g.
//   diagnostics-general.spec.ts: General › Default state
//   client-lists.spec.ts: Port forwarding › Field validation
//   segments.spec.ts: IP Settings › Default state
test('Checked and disabled states are exposed', async ({page}) => {
  await expect(example(page, 'Checked').getByRole('radio', {name: 'Option 2 (Selected)'})).toBeChecked();

  const disabled = example(page, 'Disabled').getByRole('radio', {name: 'Disabled checked option 2'});

  await expect(disabled).toBeDisabled();
  await expect(disabled).toBeChecked();
});
