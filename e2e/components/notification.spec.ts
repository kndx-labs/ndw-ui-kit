import {expect, test} from '@playwright/test';
import {example, openShowcase} from '../showcase';

// UI tests wait for toasts such as 'Settings saved' and close the ones that cover a control: today by
// .ndw-notification filtered by text and .ndw-notification__close-button (the UI tests' closeNotifications()).
// What we want: a notification exposed as a status (or an alert for errors), so that its text is announced and
// found by role.

test.beforeEach(async ({page}) => {
  await openShowcase(page, 'ndwu-notification');
});

// UI tests: 11 tests read or close a notification, e.g.
//   static-routes.spec.ts: DNS-Based Routes: Domain Name Lists › Create list with lines of addresses which equals or e…
//   esim.spec.ts: Esim › Rename eSim profile
//   diagnostics-dsl.spec.ts: Diagnostics -> DSL › DSL line disconnect report states (mocked) › Failed delete: notifica…
test('Notification is a status or an alert with its text', async ({page}) => {
  const section = example(page, 'Variants');

  await expect(
    section.getByRole('status').or(section.getByRole('alert'))
      .filter({hasText: 'Info notification'}),
  ).toBeVisible();
  await expect(
    section.getByRole('alert').filter({hasText: 'Error notification'}),
    'Error should be an alert',
  ).toBeVisible();
});
