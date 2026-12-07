import {expect, test} from '@playwright/test';
import {example, openShowcase} from '../showcase';

// UI tests find some elements by test id: testIdAttribute is data-qa-id in the UI tests. Web interface components
// set it on the error of a field (ndw-input-error__<control name>, ndw-text-area-error__<control name>,
// ndw-select-error__<control name>) and on the checkboxes of a table ("<table id>-element-checkbox",
// "<table id>-select-all-checkbox"). The UI tests' field matchers (toBeRequiredField(), toBeIpv4Field()...) fall
// back to the error test id too. ndw-ui-kit components set no test ids yet.
// What we want: the same data-qa-id as the web interface components, so the UI tests keep finding these elements.

// UI tests: 77 tests find the error of a text field by its test id, e.g.
//   firewall.spec.ts: Firewall ${profile.tab} › Default state and validation › Validation
//   static-routes.spec.ts: IPv4 - Field validation › Route to host
//   wireless-acl.spec.ts: Add clients, field validation, sorting › 'Add client' popup field validation
test('Error of a text field has the test id ndw-input-error__<control name>', async ({page}) => {
  await openShowcase(page, 'ndwu-input');

  const invalid = example(page, 'Invalid');

  await expect(invalid.getByTestId('ndw-input-error__input')).toHaveText(/Only numbers and characters/);
});

// UI tests: 6 tests find the error of a text area by its test id, e.g.
//   5-sms.spec.ts: Fields and buttons validation › Send 'Check balance' SMS
//   other-connections.spec.ts: Open VPN test › Open VPN › Validation
//   keyword-filter.spec.ts: Keyword filter tab test › Keyword filter › Keyword Group name uniqueness (case-insensitive…
test('Error of a text area has the test id ndw-text-area-error__<control name>', async ({page}) => {
  await openShowcase(page, 'ndwu-textarea');

  const invalid = example(page, 'Invalid');

  await expect(invalid.getByTestId('ndw-text-area-error__text')).toHaveText('This field is required');
});

// UI tests: 6 tests find the error of a dropdown by its test id, e.g.
//   2-data-usage-and-limit.spec.ts: Mobile traffic › Field validation
//   4-wisp.spec.ts: WISP › WISP mode
//   other-connections.spec.ts: Site-To-Site VPN › Site-To-Site IPsec VPN › Validation phase 1 section
test('Error of a dropdown has the test id ndw-select-error__<control name>', async ({page}) => {
  await openShowcase(page, 'ndwu-select-field');

  const required = example(page, 'Required');
  const country = required.getByRole('combobox', {name: 'Country'});

  await country.click();
  await page.keyboard.press('Escape');
  await country.blur();

  await expect(required.getByTestId('ndw-select-error__country')).toHaveText('This field is required');
});

// UI tests: 6 tests find table checkboxes by their test ids, e.g.
//   firewall.spec.ts: Firewall ${profile.tab} › Many rules: details, move and copy, drag and drop, selection › Row sel…
//   static-routes.spec.ts: IPv4 - Add routes, sorting › Row selection: select one, select all, delete selected
//   wifi-system.spec.ts: Wi-Fi system › Check acquired extender
test('Table checkboxes have the test ids <table id>-element-checkbox and -select-all-checkbox', async ({page}) => {
  await openShowcase(page, 'ndwu-table');

  // The full table is shown twice (light and dark) under one h3: take the first one
  const table = page.locator('section')
    .filter({has: page.getByRole('heading', {name: 'Table with all features', exact: true, level: 3})})
    .getByRole('table')
    .first();
  const row = table.getByRole('row')
    .filter({hasText: 'Hogwarts-IoT'});

  await expect(table.getByTestId(/select-all-checkbox$/).getByRole('checkbox')).toBeVisible();
  await expect(row.getByTestId(/element-checkbox$/).getByRole('checkbox')).toBeVisible();
});
