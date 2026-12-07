import {expect, test} from '@playwright/test';
import {example, openShowcase} from '../showcase';

// The UI tests' toBePasswordField() fills passwords of different strength and checks the strength hint, then shows and
// hides the password. Today it finds the eye icon by [title="Show password"] / [title="Hide password"] and the
// strength meter by .ndw-password__strength-meter--good/--fair/--error. What we want: a named toggle button and
// the strength as text the user (and the test) can read.

test.beforeEach(async ({page}) => {
  await openShowcase(page, 'ndwu-password-input-field');
});

// UI tests: 4 tests show and hide a password with toBePasswordField(), e.g.
//   users-and-access.spec.ts: Create new user form
//   smb-server.spec.ts: SMB Server @storage › Create user
//   opkg.spec.ts: OPKG › OPKG users › Add user
test('Password is hidden and the toggle button shows and hides it', async ({page}) => {
  const section = example(page, 'Default (empty)');
  const password = section.getByRole('textbox', {name: 'Password', exact: true});

  await password.fill('12345678Abcdef');
  await expect(password).toHaveAttribute('type', 'password');

  await section.getByRole('button', {name: 'Show password'}).click();
  await expect(password).toHaveAttribute('type', 'text');
  await expect(password).toHaveValue('12345678Abcdef');

  await section.getByRole('button', {name: 'Hide password'}).click();
  await expect(password).toHaveAttribute('type', 'password');
});

// UI tests: 4 tests find the show / hide password button by its name, e.g.
//   users-and-access.spec.ts: Create new user form
//   smb-server.spec.ts: SMB Server @storage › Create user
//   opkg.spec.ts: OPKG › OPKG users › Add user
test('Toggle button is named in every state of the field', async ({page}) => {
  for (const heading of ['Default (empty)', 'Weak Password', 'Average Password', 'Strong Password', 'Required']) {
    await expect(
      example(page, heading).getByRole('button'),
      `Toggle in '${heading}' should be named`,
    ).toHaveAccessibleName(/(Show|Hide) password/);
  }
});

// UI tests: 17 tests check that a password field is required, e.g.
//   3-mobile.spec.ts: Modems › Validation
//   4-wisp.spec.ts: Wireless connection Settings › Network protection algorithms
//   ethernet-cable.spec.ts: Ethernet Cable Connections: field validation › ISP Authentication
test('Required password left empty shows its error as the accessible description', async ({page}) => {
  const password = example(page, 'Required').getByRole('textbox', {name: 'Password'});

  await expect(password).toHaveAccessibleDescription(/Required field/);
});
