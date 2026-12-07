import {expect, test} from '@playwright/test';
import {example, openShowcase} from '../showcase';

// ndw4 autotests fill text areas (OpenVPN config, SMS, domain lists, Web CLI) and check their errors. Today the
// field is found by .ndw-text-area__value or textarea[formcontrolname=...] and the error by
// data-qa-id="ndw-text-area-error__<control>". What we want: the same as for a text field.

test.beforeEach(async ({page}) => {
  await openShowcase(page, 'ndwu-textarea');
});

// ndw4-pwt: 9 tests use a text area, e.g.
//   5-sms.spec.ts: Fields and buttons validation › Send 'Check balance' SMS
//   6-ussd.spec.ts: USSD codes › Fields validation
//   other-connections.spec.ts: Open VPN test › Open VPN › Validation
test('Text area is a textbox named by its label and takes several lines', async ({page}) => {
  const comment = example(page, 'Default (empty)').getByRole('textbox', {name: 'Comment', exact: true});

  await comment.fill('line 1\nline 2');
  await expect(comment).toHaveValue('line 1\nline 2');
  await expect(comment).toHaveAccessibleDescription('This is helper text');
});

// ndw4-pwt: 6 tests read the error of a text area, e.g.
//   5-sms.spec.ts: Fields and buttons validation › Send 'Check balance' SMS
//   other-connections.spec.ts: Open VPN test › Open VPN › Validation
//   keyword-filter.spec.ts: Keyword filter tab test › Keyword filter › Keyword Group name uniqueness (case-insensitive…
test('Error of an invalid text area is its accessible description', async ({page}) => {
  const comment = example(page, 'Invalid').getByRole('textbox', {name: 'Comment'});

  await expect(comment).toHaveAttribute('aria-invalid', 'true');
  await expect(comment).toHaveAccessibleDescription(/This field is required/);
});
