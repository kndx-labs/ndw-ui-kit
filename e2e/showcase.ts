import {type Locator, type Page, expect} from '@playwright/test';

// The playground is the test fixture: each component has an overview page with its examples, every example under an
// h4 heading. The page shows them twice (light and dark theme) on desktop and once on mobile, so the tests take the
// first visible theme column. Only this helper knows the playground's markup; the tests find components the way
// ndw4 autotests do: by role and accessible name.

export async function openShowcase(page: Page, component: string): Promise<void> {
  await page.goto(`/component/${component}/overview`);
  await expect(
    page.getByRole('main').getByRole('heading')
      .first(),
  ).toBeVisible();
}

export function example(page: Page, heading: string): Locator {
  const column = page.locator('.theme-column').filter({visible: true})
    .first();

  return column
    .locator('.state-section, .section, .notification-section')
    .filter({has: page.getByRole('heading', {name: heading, exact: true, level: 4})});
}
