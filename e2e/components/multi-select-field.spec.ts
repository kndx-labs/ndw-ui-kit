import {expect, test} from '@playwright/test';
import {example, openShowcase} from '../showcase';

// ndw4 autotests use multi-select dropdowns for client lists, IPsec algorithms, policies. Today they toggle options
// with selectOption() on the hidden native <select> and read the selection from the qa-select-multiple-value
// attribute (ndw4-pwt toBeMultiSelectField(), OtherConnections.selectCheckboxesInMultiselectDropdown()).
// What we want: the visible combobox found by its label, options toggled in its multi-selectable listbox, the
// selection read with toHaveValues() (a native <select multiple> behind the combobox, see select-field.spec.ts).

test.beforeEach(async ({page}) => {
  await openShowcase(page, 'ndwu-multi-select-field');
});

// ndw4-pwt: 7 tests use a multi-select dropdown, e.g.
//   other-connections.spec.ts: Site-To-Site VPN › Site-To-Site IPsec VPN › Validation phase 1 section
//   wifi-system.spec.ts: Transition Log › Transition Log › Filtering
//   application-filter.spec.ts: Application filter tab test › Application Filter › Validation
test('Multi-select is a combobox named by its label, its listbox allows several options', async ({page}) => {
  const countries = example(page, 'Basic').getByRole('combobox', {name: 'Countries', exact: true});

  await expect(countries).toHaveText('Pick countries');
  await countries.click();

  await expect(page.getByRole('listbox'), 'Listbox should allow selecting several options').toHaveAttribute(
    'aria-multiselectable',
    'true',
  );
});

// ndw4-pwt: 5 tests open a multi-select dropdown and tick its options, e.g.
//   wifi-system.spec.ts: Transition Log › Transition Log › Filtering
//   static-routes.spec.ts: Connection policy selector › DNS-based routes: rules table shows the rules of the selected …
//   static-routes.spec.ts: IPv6 routes › Default state
test('Options are toggled in the listbox by their name', async ({page, isMobile}) => {
  const countries = example(page, 'Basic').getByRole('combobox', {name: 'Countries', exact: true});
  const listbox = page.getByRole('listbox');

  await countries.click();
  await listbox.getByRole('option', {name: 'Germany', exact: true}).click();
  await listbox.getByRole('option', {name: 'Austria', exact: true}).click();

  await expect(listbox, 'List should stay open while options are toggled').toBeVisible();
  await expect(listbox.getByRole('option', {selected: true})).toHaveText(['Germany', 'Austria']);

  await listbox.getByRole('option', {name: 'Germany', exact: true}).click();
  await expect(listbox.getByRole('option', {selected: true}), 'Second click should deselect the option').toHaveText([
    'Austria',
  ]);

  // On a phone the list is a sheet: the selection is applied with its Confirm button
  if (isMobile) {
    await page.getByRole('button', {name: 'Confirm', exact: true}).click();
  } else {
    await page.keyboard.press('Escape');
  }

  await expect(listbox).toBeHidden();
  await expect(countries, 'Field should show the selected options').toHaveText('Austria');
  await expect(countries).toHaveValues(['at']);
});

// ndw4-pwt: 6 tests find a multi-select dropdown by its label, e.g.
//   other-connections.spec.ts: Site-To-Site VPN › Site-To-Site IPsec VPN › Validation phase 1 section
//   wifi-system.spec.ts: Transition Log › Transition Log › Filtering
//   static-routes.spec.ts: Connection policy selector › DNS-based routes: rules table shows the rules of the selected …
test('Required multi-select keeps its label as the name and is marked required', async ({page}) => {
  const countries = example(page, 'Required').getByRole('combobox', {name: 'Countries', exact: true});

  await expect(countries).toHaveAttribute('aria-required', 'true');
});
