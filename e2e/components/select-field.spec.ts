import {expect, test} from '@playwright/test';
import {example, openShowcase} from '../showcase';

// ndw4 autotests use dropdowns more than any other field: they pick a value, read the selected value back, check the
// list of offered options and that a disabled dropdown can't be changed. They pick with selectOption() and read with
// toHaveValue(), but on the hidden native <select> of ndw-select, found with the combobox() helper and includeHidden.
// What we want: the same selectOption() and toHaveValue() on the visible combobox, found by role and its label.
// Playwright's selectOption() needs a native <select>: the combobox itself, or the control of a <label> around it.
// The list a user opens with a click stays a listbox of named options.

test.beforeEach(async ({page}) => {
  await openShowcase(page, 'ndwu-select-field');
});

// ndw4-pwt: 41 tests read the value of a dropdown, e.g.
//   firewall.spec.ts: Firewall ${profile.tab} › Default state and validation › Default state
//   static-routes.spec.ts: Connection policy selector › IPv6: route editor preselects the policy selected on the page
//   3-mobile.spec.ts: Modems › Set values, save changes, check values
test('Dropdown is a combobox named by its label and shows the selected option', async ({page}) => {
  const country = example(page, 'Basic').getByRole('combobox', {name: 'Country', exact: true});

  await expect(country, 'Dropdown should be found by its label').toBeVisible();
  await expect(country, 'Closed dropdown should say so').toHaveAttribute('aria-expanded', 'false');
  await expect(country, 'Empty dropdown should show its placeholder').toHaveText('Choose country');
  await expect(country, 'Value of an empty dropdown should be read with toHaveValue()').toHaveValue('');
});

// ndw4-pwt: 75 tests pick an option of a dropdown with selectOption(), e.g.
//   firewall.spec.ts: Firewall ${profile.tab} › Default state and validation › New rule gets interface selected at the…
//   static-routes.spec.ts: IPv4 - Field validation › Route to host
//   1-connection-policies.spec.ts: Connection Policies › Add clients to ${c.TEST_POLICY}
test('Option is picked with selectOption() by its label or value', async ({page}) => {
  // ndw4-pwt picks by the label from the device dictionary, fillForm() by the value
  const country = example(page, 'Basic').getByRole('combobox', {name: 'Country', exact: true});

  await country.selectOption({label: 'Germany'});
  await expect(country).toHaveValue('de');
  await expect(country, 'Dropdown should show the picked option').toHaveText('Germany');

  await country.selectOption('ch');
  await expect(country).toHaveValue('ch');
  await expect(country).toHaveText('Switzerland');
});

// ndw4-pwt: 7 tests open a dropdown with a click and pick an option from its list, e.g.
//   dns-configuration.spec.ts: DNS Configuration › Profile name validation
//   settings.spec.ts: Settings › Switching theme
//   ethernet-cable.spec.ts: Ethernet Cable Connections: two ISPs on one port (emulated) › New connection: the shared p…
test('Click opens the listbox and an option is picked by its name', async ({page}) => {
  const country = example(page, 'Basic').getByRole('combobox', {name: 'Country', exact: true});

  await country.click();

  const listbox = page.getByRole('listbox');

  await expect(listbox, 'Click should open the list of options').toBeVisible();
  await expect(country, 'Opened dropdown should say so').toHaveAttribute('aria-expanded', 'true');

  await listbox.getByRole('option', {name: 'Germany', exact: true}).click();

  await expect(listbox, 'List should close after an option is picked').toBeHidden();
  await expect(country, 'Dropdown should show the picked option').toHaveText('Germany');
  await expect(country).toHaveAttribute('aria-expanded', 'false');
  await expect(country).toHaveValue('de');
});

// ndw4-pwt: 8 tests check which option of a dropdown is selected, e.g.
//   firewall.spec.ts: Firewall ${profile.tab} › Default state and validation › Default state
//   static-routes.spec.ts: Connection policy selector › IPv6: route editor preselects the policy selected on the page
//   ethernet-cable.spec.ts: Ethernet Cable Connections: field validation › Ethernet connection
test('Opened listbox marks the selected option', async ({page}) => {
  const country = example(page, 'Basic').getByRole('combobox', {name: 'Country', exact: true});

  // The list itself is what this test checks, so the option is picked in it the way a user does
  await country.click();
  await page.getByRole('option', {name: 'Germany', exact: true}).click();
  await country.click();

  await expect(
    page.getByRole('listbox').getByRole('option', {selected: true}),
    'Only the picked option should be selected',
  ).toHaveAccessibleName('Germany');
});

// ndw4-pwt: 18 tests check the options a dropdown offers, e.g.
//   firewall.spec.ts: Firewall ${profile.tab} › Default state and validation › Default state
//   2-data-usage-and-limit.spec.ts: Mobile traffic › Field validation
//   3-mobile.spec.ts: Modems › Validation
test('Listbox lists the offered options, without hidden ones', async ({page}) => {
  // ndw4-pwt toHaveItems() compares the option list with the expected labels; AccessPoints.selectProtection() checks
  // that an option is offered to the user before picking it
  const region = example(page, 'Hidden option').getByRole('combobox', {name: 'Region', exact: true});

  await region.click();

  const options = page.getByRole('listbox').getByRole('option');

  await expect(options.first()).toBeVisible();
  await expect(options.filter({hasText: 'Legacy region'}), 'Hidden option should not be offered').toHaveCount(0);

  for (const name of await options.allInnerTexts()) {
    await expect(
      page.getByRole('option', {name: name.trim(), exact: true}),
      'Every option should be named by its label',
    ).toHaveCount(1);
  }

  // toHaveItems() picks every offered option by its label
  await page.keyboard.press('Escape');

  for (const label of ['Germany', 'Switzerland', 'Austria']) {
    await region.selectOption({label});
    await expect(region).toHaveText(label);
  }
});

// ndw4-pwt: 5 tests close an open dropdown list with Escape, e.g.
//   static-routes.spec.ts: DNS-Based Routes: Domain Name Lists › Delete '${listName}' list by its name
//   dns-configuration.spec.ts: DNS Configuration: read-only user @read-only › Profiles can't be added or edited
//   static-routes.spec.ts: Connection policy selector › DNS-based routes: rules table shows the rules of the selected …
test('Escape closes the listbox without changing the value', async ({page}) => {
  // ndw4 autotests press Escape to close popups (firewall, static routes, client lists)
  const country = example(page, 'Basic').getByRole('combobox', {name: 'Country', exact: true});

  await country.click();
  await expect(page.getByRole('listbox')).toBeVisible();
  await page.keyboard.press('Escape');

  await expect(page.getByRole('listbox')).toBeHidden();
  await expect(country).toHaveText('Choose country');
  await expect(country).toHaveValue('');
});

// ndw4-pwt: 5 tests check that a dropdown is disabled or enabled, e.g.
//   firewall.spec.ts: Firewall ${profile.tab} › Default state and validation › New rule gets interface selected at the…
//   system-settings-wifi.spec.ts: System settings: Wi-Fi › System settings: Wi-Fi country on an MWS member (mocked)
//   dns-configuration.spec.ts: DNS Configuration › Server dialog: IPv6
test('Disabled dropdown is disabled for assistive technology and does not open', async ({page}) => {
  const country = example(page, 'Disabled').getByRole('combobox', {name: 'Country', exact: true});

  await expect(country).toBeDisabled();
  await expect(country).toHaveText('Switzerland');
  await country.click({force: true});
  await expect(page.getByRole('listbox')).toBeHidden();

  await expect(country).toHaveValue('ch');
  await expect(country.selectOption('de', {timeout: 2_000}), 'selectOption() should wait for a disabled dropdown')
    .rejects.toThrow(/not enabled/);
});

// ndw4-pwt: 76 tests find a dropdown by its label: a "*" in the name would break them, e.g.
//   firewall.spec.ts: Firewall ${profile.tab} › Default state and validation › New rule gets interface selected at the…
//   static-routes.spec.ts: IPv4 - Field validation › Route to host
//   3-mobile.spec.ts: Modems › Validation
test('Required dropdown keeps its label as the name and is marked required', async ({page}) => {
  // ndw4 autotests find fields by the label from the device dictionary; a required mark must not change the name
  const country = example(page, 'Required').getByRole('combobox', {name: 'Country', exact: true});

  await expect(country).toBeVisible();
  await expect(country).toHaveAttribute('aria-required', 'true');
});

// ndw4-pwt: 6 tests read the error of a dropdown, e.g.
//   2-data-usage-and-limit.spec.ts: Mobile traffic › Field validation
//   4-wisp.spec.ts: WISP › WISP mode
//   other-connections.spec.ts: Site-To-Site VPN › Site-To-Site IPsec VPN › Validation phase 1 section
test('Required dropdown left empty shows its error as the accessible description', async ({page}) => {
  // ndw4-pwt toBeRequiredField(): today the error is found by data-qa-id="ndw-select-error__<control>"
  const country = example(page, 'Required').getByRole('combobox', {name: 'Country'});

  await country.click();
  await page.keyboard.press('Escape');
  await country.blur();

  await expect(country).toHaveAttribute('aria-invalid', 'true');
  await expect(country).not.toHaveAccessibleDescription('');
});
