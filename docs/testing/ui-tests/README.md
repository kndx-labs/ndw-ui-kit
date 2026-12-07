# UI tests and ndw-ui-kit components

The web interface is moving to ndw-ui-kit components. The Playwright UI tests find and drive those components
thousands of times. When a component changes the way it can be found or used, the UI tests break all at once: after
the screen-reader changes of the dropdown, `selectOption()` stopped working and about half of the web tests failed.

This folder records how the autotests use components today, and the component tests in [`e2e/`](../../../e2e)
describe how we want them to be used. They run against the playground, so a change that breaks the contract is seen
in ndw-ui-kit before it reaches the web interface. Jira: CW-486.

| What | Where |
|---|---|
| Every locator, action and assertion of the UI tests, grouped by component | [inventory.md](inventory.md) (generated) |
| Component tests: the contract | [e2e/components/](../../../e2e/components) |
| Why each component test exists: the UI tests that rely on it | the `// UI tests:` comment above each test (generated) |
| The scripts that build them | [tools/](tools) |

Every component test has a comment like this one: how many UI tests depend on the same behaviour, and a few of
them by name (spec file: test › step). It is the reason to keep the test, and the list of UI tests to check when the
contract changes.

<!-- UI tests comment of select-field.spec.ts › Option is picked with selectOption() by its label or value -->
```ts
// UI tests: 75 tests pick an option of a dropdown with selectOption(), e.g.
//   firewall.spec.ts: Firewall ${profile.tab} › Default state and validation › New rule gets interface selected at the…
//   static-routes.spec.ts: IPv4 - Field validation › Route to host
//   1-connection-policies.spec.ts: Connection Policies › Add clients to ${c.TEST_POLICY}
test('Option is picked with selectOption() by its label or value', async ({page}) => {
```

We keep a component test only when at least three UI tests rely on the same behaviour: rarer cases are left to
the UI tests themselves. `build.cjs` warns about a component test with fewer.

The code examples below are lines of the specs, and [tools/check-readme.cjs](tools/check-readme.cjs) fails when one
is not: run it after changing a spec. `build.cjs` refreshes the comment above from the spec and runs the check.

## How the autotests work today

The figures are from the UI tests at `df062a5` (2026-12-07): 166 files, 2953 locator definitions, 2482 actions on
locators, 3208 assertions.

- **Role and accessible name first.** Most locators are `getByRole(role, {name: get('localization.key')})`: the name
  is the text the user sees, looked up in the device's localization dictionary, so the same test runs in every
  language. By role: button 324, textbox 226, row 219, checkbox 176, cell 89, switch 80, columnheader 66, tab 60.
  `exact: true` is added where one name is part of another.
- **But not only.** By the last step of a locator: `getByRole` 1263, CSS class 541, `getByText` 203, `getByTestId`
  181, the `combobox()` helper 159, `getByLabel` 152, tag 84, attribute 57. CSS classes are `.ndw-*` component classes
  and their state modifiers (`ndw-tabs__tab--active`, `ndw-picker__button--active`, `ndw-link--disabled`), test ids are
  `data-qa-id` attributes (`testIdAttribute: 'data-qa-id'`).
- **Dialogs** are scoped with `.dialog-content`, not with role `dialog`.
- **Page load** is waited for by `ndw-root` and the spinners `.ndw-page-wrapper__spinner` and `ndw-spinner`.
- **Mobile.** Every test also runs at 320 px, the smallest width the web interface supports. Some helpers branch on the
  viewport (help hints are read from `.tippy-content` on desktop and `.ndw-help__mobile-content--visible` on mobile).
- **Retries.** `check()` / `uncheck()` (248 calls) call `setChecked()` inside `toPass()` and close toasts between tries,
  because a toast can cover the control.
- **Keyboard.** `Escape` closes lists and dialogs, `Enter` submits some fields.

### Helpers and matchers that depend on component markup

These are the places where a change of markup breaks many tests at once. Calls are counted in the whole of the UI tests.

| Helper / matcher                                                                            | Calls | Relies on                                                                                                                                         |
| ------------------------------------------------------------------------------------------- | ----: | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `combobox(root, name)`                                                                      |   159 | the hidden native `<select>` of `ndw-select`: `select` that also has role `combobox` with `includeHidden: true`, then filtered to the visible one |
| `fillForm()` / `checkFormValues()`                                                          |   146 | `selectOption(value)` on the native `<select>`, `fill()` on inputs, `setChecked()` on checkboxes                                                  |
| `toHaveItems()`                                                                             |    24 | the `<option>` elements of the native `<select>`, picked one by one with `selectOption({label})`                                                  |
| `toBeMultiSelectField()`                                                                    |    11 | the native `<select multiple>`, the `qa-select-multiple-value` attribute, `.ndw-select-multiple__chip`, `.toggle-wrapper__label`                  |
| `toBeRequiredField()`, `toBeIpv4Field()`, `toBeNumberRangeField()` and other field matchers |   447 | the error under the field: `ndw-helper-message` two levels above the input, or `data-qa-id="ndw-<tag>-error__<name attribute>"`                   |
| `toBePasswordField()`                                                                       |     1 | `[title="Show password"]` / `[title="Hide password"]`, `.password-hint__*`, `.ndw-password__strength-meter`                                       |
| `toBeSortableBy()`                                                                          |    53 | `columnheader` by name, a click on it, `cell` text, `ng-reflect-value` of custom cells                                                            |
| `toHaveRowActions()`                                                                        |     6 | `data-qa-id` `…-select-all-checkbox` and `…-element-checkbox` around the table checkboxes, a Confirm button                                       |
| `Common.clickOnTab()`                                                                       |    54 | role `tab` by name                                                                                                                                |
| `Common.checkHintButton()`                                                                  |     1 | `.ndw-help__icon` / `.ndw-help__question`, `.tippy-content`, `.ndw-help__mobile-content--visible`                                                 |
| `checkCopyButton()`                                                                         |     6 | the sprite `href` of the icon switching from `#copy` to `#check-mark-small`                                                                       |

## What we want

The component tests use the same Playwright API the autotests use, and only what a user can see or a screen reader
can announce:

1. **Role and accessible name.** A control is found by its role and the name of its visible label. The name is the
   label alone: no "*" for a required field, no secondary text, no counter, no text of buttons inside it.
2. **State from ARIA.** Checked, selected, expanded, disabled, required, invalid, sort order: `toBeChecked()`,
   `{selected: true}`, `aria-expanded`, `toBeDisabled()`, `aria-required`, `aria-sort`. Not CSS classes.
3. **Errors are the accessible description** of their field (`aria-describedby`), so a test reads them with
   `toHaveAccessibleDescription()` without knowing the markup around the field.
4. **No hidden elements in locators.** A test finds the control the user sees. A dropdown is the `combobox` found by
   its label, and the test picks with `selectOption()` and reads with `toHaveValue()` / `toHaveValues()` on that
   combobox, as UI tests do today. No `includeHidden`, no `combobox()` helper, no `<option>` locators. Playwright's
   `selectOption()` works only on a native `<select>`: the combobox element itself, or the control of a `<label>`
   around it. The list a user opens with a click is a `listbox` of named `option`s.
5. **Every control that can be clicked has a name**, icon-only buttons too: Clear, Show password, Delete
   `<row>`, More actions for `<row>`, the checkbox of a table row.
6. **The same locator works at 320 px.** On a phone a list may open in a sheet and be applied with its button, but
   the roles and names stay the same, and nothing covers the control the test clicks.
7. **The test ids the UI tests use stay.** The one exception to "what a user can see": web interface components set
   `data-qa-id` on field errors and table checkboxes, and the UI tests find them with `getByTestId()`. ndw-ui-kit
   components set the same ids, so those locators keep working.

## Components

For each component: what the autotests do today (counts from [inventory.md](inventory.md), where a call is counted
on the component its locator points at), what we want with lines from its spec, and a link to the spec. Each spec
takes its examples from the playground: `example(page, 'Basic')` is the example under the heading "Basic" on the
component's overview page. A test that fails is a gap between the component and the contract, see
[Gaps found](#gaps-found).

### Dropdown

Web interface `ndw-select`, ndw-ui-kit select-field. 216 locators, 392 actions, 215 assertions.
Spec: [select-field.spec.ts](../../../e2e/components/select-field.spec.ts).

Today almost every locator goes through `combobox(root, get('label'))` (159 calls), and 327 of the 392 actions are
`selectOption()` on the hidden `<select>`. Values are read with `toHaveValue()` (74) and options with `toHaveItems()`
(23). The few tests that open the list use `.ndw-select__input` and `.ndw-select__list`. When the native `<select>`
became `aria-hidden`, `getByRole('combobox')` stopped finding it: that is what broke half of the tests.

We keep `selectOption()` and `toHaveValue()`, on the combobox found by role and label:

```ts
const country = example(page, 'Basic').getByRole('combobox', {name: 'Country', exact: true});
await country.selectOption({label: 'Germany'});
await expect(country).toHaveValue('de');
await country.selectOption('ch');
await expect(country).toHaveValue('ch');
```

A disabled dropdown makes `selectOption()` wait and fail with "not enabled". The list a user opens with a click:

```ts
const listbox = page.getByRole('listbox');
await listbox.getByRole('option', {name: 'Germany', exact: true}).click();
await expect(country).toHaveValue('de');
```

Required: `aria-required`. The error: the accessible description.

### Multi-select dropdown

Web interface `ndw-select-multiple`, ndw-ui-kit multi-select-field. Used through `toBeMultiSelectField()` (11 calls) and
`OtherConnections.selectCheckboxesInMultiselectDropdown()`. Spec:
[multi-select-field.spec.ts](../../../e2e/components/multi-select-field.spec.ts).

```ts
const countries = example(page, 'Basic').getByRole('combobox', {name: 'Countries', exact: true});
const listbox = page.getByRole('listbox');
await countries.click();
await listbox.getByRole('option', {name: 'Germany', exact: true}).click();
await listbox.getByRole('option', {name: 'Austria', exact: true}).click();
await expect(listbox.getByRole('option', {selected: true})).toHaveText(['Germany', 'Austria']);
```

The listbox has `aria-multiselectable="true"`. The selection is applied with Escape on desktop and with the sheet's
Confirm button on a phone, and read with `toHaveValues()`: a native `<select multiple>` behind the combobox.

### Text input, password, text area

Web interface `ndw-input`, `ndw-password`, `ndw-text-area`, `ndw-port-range`; ndw-ui-kit input-field,
password-input-field, textarea-field. 387 locators, 594 actions, 775 assertions. Specs:
[input-field.spec.ts](../../../e2e/components/input-field.spec.ts),
[password-input-field.spec.ts](../../../e2e/components/password-input-field.spec.ts),
[textarea.spec.ts](../../../e2e/components/textarea.spec.ts).

Today: `getByRole('textbox', {name: get()})` (105) or `getByLabel(get())` (55), `fill()` (507) and `clear()` (38),
`toHaveValue()`. Validation is checked by the field matchers (`toBeRequiredField()` 171, `toBeNumberRangeField()`
84, `toBeIpv4Field()` 56…), which fill values and read the error from `ndw-helper-message` or
`data-qa-id="ndw-input-error__<name>"`: 170 more locators, 347 assertions (`toHaveText` 208, `toBeHidden` 120).
Port ranges are found by `.ndw-port-range .ndw-input__value`.

```ts
const field = example(page, 'Required Invalid').getByRole('textbox', {name: 'Required Field'});
await expect(field).toHaveAccessibleDescription(/Enter a valid email address/);
await field.fill('user@example.com');
await expect(field).not.toHaveAccessibleDescription(/Enter a valid email address/);
```

```ts
const section = example(page, 'Default (empty)');
const password = section.getByRole('textbox', {name: 'Password', exact: true});
await section.getByRole('button', {name: 'Show password'}).click();
await expect(password).toHaveAttribute('type', 'text');
```

### Checkbox

Web interface `ndw-checkbox` and the row checkboxes of `ndw-table`; ndw-ui-kit checkbox, checkbox-field. 184 locators,
210 assertions; `check()` 85 and `uncheck()` 45 times. Spec:
[checkbox.spec.ts](../../../e2e/components/checkbox.spec.ts).

```ts
const terms = example(page, 'Default (Size XL)').getByRole('checkbox', {name: 'Accept terms and conditions'});
await terms.setChecked(true);
await expect(terms).toBeChecked();
await expect(terms).toHaveAccessibleDescription('By checking this box, you agree to our terms of service');
```

A parent checkbox with some of its children checked is `toBeChecked({indeterminate: true})`, like the Select all box
of a table.

### Switch

Web interface `ndw-toggle`, ndw-ui-kit toggle, toggle-field. 93 locators, 92 assertions, `check()` / `uncheck()` 59
times. Switches without a label are found inside their row or card: `row.getByRole('switch')`. The web interface also
puts a `role="status"` label (On / Off) next to the switch, which tests read. Spec:
[toggle.spec.ts](../../../e2e/components/toggle.spec.ts).

```ts
const notifications = example(page, 'Default (Size XL)').getByRole('switch', {name: 'Enable notifications'});
await notifications.setChecked(true);
await expect(notifications).toBeChecked();
await expect(example(page, 'Without Label').getByRole('switch')).not.toHaveAccessibleName('');
```

### Radio buttons

Web interface `ndw-radio-buttons`, ndw-ui-kit radio-group, radio-field. 19 locators: `getByRole('radio', {name:
get()})`, `check()`. Spec: [radio.spec.ts](../../../e2e/components/radio.spec.ts).

```ts
const section = example(page, 'Default (Size XL)');
const first = section.getByRole('radio', {name: 'Option 1', exact: true});
const second = section.getByRole('radio', {name: 'Option 2', exact: true});
await first.check();
await second.check();
await expect(first).not.toBeChecked();
```

### Button

Web interface `ndw-button`, `ndw-copy-button`; ndw-ui-kit button, icon-button. 358 locators, 656 actions (`click()`
594), 324 assertions (`toBeEnabled()` 86, `toBeDisabled()` 82). Segmented pickers are checked by the class
`ndw-picker__button--active` (19). Spec: [button.spec.ts](../../../e2e/components/button.spec.ts).

```ts
await expect(example(page, 'Button Types').getByRole('button', {name: 'Primary', exact: true})).toBeEnabled();
await expect(example(page, 'With icon').getByRole('button', {name: 'Primary', exact: true})).toBeVisible();
```

Icon-only buttons must have a name too: every button of the icon-button examples is checked with
`not.toHaveAccessibleName('')`.

### Tabs

Web interface `ndw-tabs`, ndw-ui-kit tabs. 64 locators, `Common.clickOnTab()` 54 times. The active tab is checked by the
class `ndw-tabs__tab--active` (7), once by `aria-selected`. Spec: [tabs.spec.ts](../../../e2e/components/tabs.spec.ts).

```ts
const tab1 = tablist.getByRole('tab', {name: 'Tab 1', exact: true});
await tab1.click();
await expect(tab1).toHaveAttribute('aria-selected', 'true');
await expect(tablist.getByRole('tab', {selected: true})).toHaveCount(1);
```

A tab with a counter keeps its title as the name, so `name: get(...), exact: true` keeps working.

### Table

Web interface `ndw-table`, `ndw-paginator`; ndw-ui-kit table. The most used component after inputs and buttons: 494
locators, 266 assertions. Rows by role and text, cells by index, column headers by name; `toHaveCount()` 99,
`toBeSortableBy()` 27, `toHaveRowActions()` (select all, select a row, delete), drag and drop of rows. Spec:
[table.spec.ts](../../../e2e/components/table.spec.ts).

```ts
await expect(row.getByRole('cell').filter({hasText: '192.168.1.15'})).toBeVisible();
await expect(row.getByRole('button', {name: 'Delete Hogwarts-IoT'})).toBeVisible();
await expect(row.getByRole('button', {name: 'More actions for Hogwarts-IoT'})).toBeVisible();
const band = demo(page).getByRole('columnheader', {name: 'Band'});
await band.getByRole('button', {name: 'Band'}).click();
await expect(band).toHaveAttribute('aria-sort', 'ascending');
```

`row` is the row with the text "Hogwarts-IoT"; its checkbox and switch must have names too.

### Dialog

Web interface `ndw-dialog`, ndw-ui-kit modal. 69 locators; today scoped with `.dialog-content` and closed with
`.dialog-content__top__close`. Spec: [dialog.spec.ts](../../../e2e/components/dialog.spec.ts).

```ts
const dialog = page.getByRole('dialog', {name: 'Operation Successful'});
await expect(dialog).toBeVisible();
await dialog.getByRole('button', {name: 'Close', exact: true}).click();
await expect(dialog).toBeHidden();
```

### Notification

Web interface `ndw-notification`, ndw-ui-kit notification. 16 locators, mostly by text; `closeNotifications()` closes
them before clicks. Spec: [notification.spec.ts](../../../e2e/components/notification.spec.ts).

A notification is found as a `status` or an `alert` filtered by its text, and an error notification is an `alert`.

### Help hint, tooltip, popover

Web interface `ndw-help`, `ndw-tooltip` (tippy.js); ndw-ui-kit tooltip, popover. 24 locators: `.ndw-help__icon`,
`.ndw-help__question`, `.tippy-content`, `.ndw-help__mobile-content--visible`. Spec:
[tooltip-popover.spec.ts](../../../e2e/components/tooltip-popover.spec.ts).

```ts
const trigger = example(page, 'Simple Popover').getByRole('button', {name: 'Help'});
await trigger.click();
const popover = page.getByRole('dialog');
await expect(popover).toBeVisible();
await expect(trigger).toHaveAttribute('aria-expanded', 'true');
```

### Link, accordion, progress

Web interface `ndw-link`, `ndw-router-link`, `ndw-expansion-block`, `ndw-progressbar`. Links are checked by `href` and
the class `ndw-link--disabled`, expansion blocks opened by `.ndw-expansion-block__header`, progress read from
`.ndw-progressbar__bar-container`. Spec:
[link-accordion-progress.spec.ts](../../../e2e/components/link-accordion-progress.spec.ts).

### Test ids

The UI tests set `testIdAttribute: 'data-qa-id'`, and so does
[e2e/playwright.config.ts](../../../e2e/playwright.config.ts). Web interface `ndw-helper-message` gets
`data-qa-id="ndw-<field>-error__<control name>"` (`ndw-input`, `ndw-text-area`, `ndw-select`, `ndw-input-select`), and
the checkboxes of `ndw-table` get `<table id>-element-checkbox` and `<table id>-select-all-checkbox`. Most tables have
no id, so the UI tests match the ending. Most `getByTestId()` calls of the UI tests look for
`ndw-input-error__<control>`. The field matchers (`toBeRequiredField()`, `toBeIpv4Field()`...) use the error test id
when the error is not next to the input, as with ndw-ui-kit fields. Spec:
[test-ids.spec.ts](../../../e2e/components/test-ids.spec.ts).

```ts
await expect(invalid.getByTestId('ndw-input-error__input')).toHaveText(/Only numbers and characters/);
await expect(row.getByTestId(/element-checkbox$/).getByRole('checkbox')).toBeVisible();
```

### Not covered yet

Picker (`ndw-picker`) and the Save / Cancel / Delete bar (`ndw-save-pattern`) have no ndw-ui-kit counterpart yet.
Status labels, badges, file input, schedule editor, switch ports and the file manager are used by few tests; their
usage is in the inventory.

## Gaps found

On 2026-12-07 the specs give 59 passed and 63 failed runs out of 122 (two projects: desktop and mobile
320 px). Every failure is a gap between the component and the contract, not a test mistake:

| Component | Gap |
|---|---|
| select-field, multi-select-field | The combobox is a `div`: `selectOption()` fails with "Element is not a `<select>` element", `toHaveValue()` with "Not an input element". |
| select-field, multi-select-field, input-field | The required "*" is part of the accessible name, so `name: 'Country', exact: true` finds nothing. |
| select-field, input-field, password-input-field | Errors are not the accessible description of the field (no `aria-describedby`). |
| input-field, password-input-field | Buttons inside fields have no name: Clear, search, the invalid-field icon, Show password in some states. |
| button | Icon-only buttons have no name. |
| checkbox, radio | The secondary text is part of the name instead of the description. |
| toggle | The switch input is not visible, so `setChecked()` can't click it; a switch without a label has no name. |
| radio | At 320 px `.ndwu-radio__input-wrapper` covers the input and `check()` can't click it. |
| table | Row checkboxes, the Select all checkbox and row switches have no name; the header of a pinnable column is named "Network SSID Pin column Resize column". |
| notification | Not a `status` or an `alert`. |
| tooltip | An icon with a tooltip is not a button, so it can't be focused or found by name. |
| progress-bar | No name. |
| input-field, textarea, select-field, table | No `data-qa-id` test ids: not on field errors, not on table checkboxes. |

## Running

Regenerate the inventory and the `// UI tests:` comments from a UI tests checkout (it uses that checkout's TypeScript
and `node_modules`; the inventory names its commit). Set `INVENTORY_MASK` to the product and brand names to leave
out, comma-separated: each is written as "Brand".

```bash
INVENTORY_MASK=<names> node docs/testing/ui-tests/tools/build.cjs <path to the UI tests checkout>
```

The comments come from [tools/reasons.cjs](tools/reasons.cjs): a rule per component test over the locator actions and
assertions a UI test reaches, in the test itself or through the page-object methods it calls
([tools/tests-index.cjs](tools/tests-index.cjs)). A match inside a `test.step` names the step.

`--json usage.json` also writes the raw data. Run the component tests against the playground:

```bash
npx playwright install chromium
corepack yarn e2e
```

The project pins Yarn 4 (`packageManager`), so run Yarn through Corepack; after `corepack enable` a plain `yarn e2e`
works too. The config starts the playground with `corepack yarn start` on port 4200, or reuses one that is already
running. Another port: `PLAYGROUND_PORT=4300 corepack yarn e2e`. The report is in `e2e/report`, traces of failed tests
in `e2e/test-results`.

### Writing a component test

- Open the component's overview page with `openShowcase(page, 'ndwu-select-field')` and take an example by its h4
  heading with `example(page, 'Basic')`. Only [`e2e/showcase.ts`](../../../e2e/showcase.ts) knows the playground
  markup.
- Inside an example, use only roles, names, descriptions and ARIA state, the way a UI test would.
- Start the spec with a comment: how UI tests use the component today, and what we want.
- Add a rule for the test to [tools/reasons.cjs](tools/reasons.cjs) and run `build.cjs`: it writes the `// UI tests:`
  comment, and warns about a test without a rule.
- After changing a spec, run `node docs/testing/ui-tests/tools/check-readme.cjs`: it fails when a README example
  shows a line the specs no longer have.
- A test that fails because the component does not meet the contract stays as it is: the failure is the to-do. Change
  a test when the contract changes on purpose, and tell the UI tests team what to change in their locators.
