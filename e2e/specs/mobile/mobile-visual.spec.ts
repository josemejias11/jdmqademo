/**
 * Mobile visual regression (runs under the `iphone` project only; pixel ignores it, no baselines).
 *
 * Baselines live in `mobile-visual.spec.ts-snapshots/`, which is gitignored
 * (`**\/*-snapshots/`, `*.png`) like the desktop visual specs. They are NOT
 * committed: generate them locally with
 *   npx playwright test --project=iphone e2e/specs/mobile/mobile-visual.spec.ts --update-snapshots
 * Baselines are macOS-generated; font rendering differs on Linux, so these
 * specs are skipped in CI (`testIgnore: /visual/` in playwright.config.ts).
 */
import { expect, withLogin as test } from '@fixtures/test-fixtures';

// Fixed title/description so the snapshot never contains random or time-based text
const TASK_TITLE = 'Test Mobile Snapshot';
const TASK_DESCRIPTION = 'Visual baseline task';

test.describe('Mobile visual regression', () => {
  test.beforeEach(async ({ authenticated: _authenticated }) => {
    // `authenticated` is requested only for its login side effect
  });

  test('mobile login', async ({ page }) => {
    // Drop the session so /login is not redirected to the dashboard
    await page.evaluate(() => localStorage.removeItem('auth_token'));
    await page.goto('/login');
    await expect(page).toHaveURL(/\/login$/);
    await expect(page.locator('input[name="username"]')).toBeVisible();

    await expect(page).toHaveScreenshot('mobile-login.png');
  });

  test('mobile tasks list with cards', async ({ tasksPage, page }) => {
    await tasksPage.goto();
    await tasksPage.createTask({ title: TASK_TITLE, description: TASK_DESCRIPTION });
    await expect(page.getByTestId('task-card')).toHaveCount(1);

    await expect(page).toHaveScreenshot('mobile-tasks-cards.png');
  });

  test('mobile delete modal', async ({ tasksPage, page }) => {
    await tasksPage.goto();
    await tasksPage.createTask({ title: TASK_TITLE, description: TASK_DESCRIPTION });

    await page.getByRole('button', { name: 'Delete task' }).click();
    await expect(page.locator('.modal.show')).toBeVisible();

    await expect(page).toHaveScreenshot('mobile-delete-modal.png');
  });
});
