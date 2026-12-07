import {expect, test} from '@playwright/test';
import {example, openShowcase} from '../showcase';

// UI tests check help hints: the UI tests' Common.checkHintButton() clicks the question mark, reads the text from
// .tippy-content (desktop) or .ndw-help__mobile-content--visible (mobile) and clicks again to close it. The question
// mark is found by .ndw-help__question / .ndw-help__icon, tooltips by .ndw-tooltip. What we want: a named trigger
// button, the hint found by role whatever the viewport, aria-expanded on the trigger.

// UI tests: 4 tests click a help icon found by CSS, e.g.
//   system-settings-poe.spec.ts: System settings: PoE › Priority hint
//   intelliqos.spec.ts: IntelliQoS › Classification help links the features it enables
//   wifi-monitor.spec.ts: Wi-Fi Monitor
test('Tooltip bound to an icon can be reached by a named control', async ({page}) => {
  // Web interface help icons: today .ndw-help__icon / .ndw-help__question
  await openShowcase(page, 'ndwu-tooltip');

  const section = example(page, 'Tooltip bound to an icon');

  await expect(
    section.getByRole('button'),
    'Icon with a tooltip should be a button, to be clicked or focused',
  ).toHaveCount(1);
  await expect(section.getByRole('button')).not.toHaveAccessibleName('');
});

// UI tests: 6 tests open a help hint and read it, e.g.
//   client-lists.spec.ts: Client details › Client details › IPv6 Tooltips
//   intelliqos.spec.ts: IntelliQoS › Classification help links the features it enables
//   wifi-monitor.spec.ts: Wi-Fi Monitor
test('Popover opens and closes with its trigger', async ({page, isMobile}) => {
  // The UI tests' checkHintButton() clicks the question mark twice. On a phone the popover is a sheet over the page,
  // so there it is closed by its own button
  await openShowcase(page, 'ndwu-popover');

  const trigger = example(page, 'Simple Popover').getByRole('button', {name: 'Help'});

  await trigger.click();

  const popover = page.getByRole('dialog');

  await expect(popover).toBeVisible();
  await expect(trigger).toHaveAttribute('aria-expanded', 'true');

  if (isMobile) {
    await popover.getByRole('button', {name: 'Close'}).click();
  } else {
    await trigger.click();
  }

  await expect(popover).toBeHidden();
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
});
