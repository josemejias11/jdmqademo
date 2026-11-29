import { Page, Locator } from '@playwright/test';
import { expect, withLogin as test } from '@fixtures/test-fixtures';
import { generateUnique } from '@utils/helpers';

const MIN_TOUCH_TARGET = 44;

async function hasHorizontalOverflow(page: Page): Promise<boolean> {
  return page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
}

async function expectNoHorizontalOverflow(page: Page): Promise<void> {
  expect(await hasHorizontalOverflow(page)).toBe(false);
}

async function expectInsideViewport(page: Page, locator: Locator): Promise<void> {
  const box = await locator.boundingBox();
  expect(box).not.toBeNull();
  const viewport = await page.evaluate(() => ({
    width: window.innerWidth,
    height: window.innerHeight
  }));
  expect(box!.x).toBeGreaterThanOrEqual(0);
  expect(box!.y).toBeGreaterThanOrEqual(0);
  expect(box!.x + box!.width).toBeLessThanOrEqual(viewport.width);
  expect(box!.y + box!.height).toBeLessThanOrEqual(viewport.height);
}

test.describe('Mobile layout', () => {
  test.beforeEach(async ({ tasksPage, authenticated: _authenticated }) => {
    // `authenticated` is requested only for its login side effect
    await tasksPage.goto();
  });

  test('should not overflow horizontally on authenticated pages', async ({ page }) => {
    const routes: Array<{ path: string; ready: () => Locator }> = [
      { path: '/dashboard', ready: () => page.locator('h2.card-title') },
      { path: '/tasks', ready: () => page.getByRole('heading', { name: 'My Tasks' }) },
      { path: '/tasks/new', ready: () => page.locator('input[name="title"]') }
    ];
    for (const { path, ready } of routes) {
      await page.goto(path);
      await expect(page).toHaveURL(new RegExp(`${path}$`));
      await expect(ready()).toBeVisible();
      await expectNoHorizontalOverflow(page);
    }
  });

  test('should not overflow horizontally on the login page', async ({ page }) => {
    // Drop the session so /login is not redirected to the dashboard
    await page.evaluate(() => localStorage.removeItem('auth_token'));
    await page.goto('/login');
    await expect(page).toHaveURL(/\/login$/);
    await expect(page.locator('input[name="username"]')).toBeVisible();
    await expectNoHorizontalOverflow(page);
  });

  test('should render tasks as cards instead of a table', async ({ tasksPage, page }) => {
    await tasksPage.createTask({ title: `Test Mobile ${generateUnique()}`, description: 'Card' });

    await expect(page.locator('table')).toHaveCount(0);
    await expect(page.getByTestId('task-card')).toHaveCount(1);
  });

  test('should expose accessible names on icon buttons', async ({ tasksPage, page }) => {
    await tasksPage.createTask({ title: `Test Mobile ${generateUnique()}`, description: 'A11y' });

    for (const name of ['View details', 'Edit task', 'Delete task', 'Mark as completed']) {
      const button = page.getByRole('button', { name });
      await expect(button).toBeVisible();
      // `title` alone is not announced reliably on touch devices; require an explicit aria-label
      await expect(button).toHaveAttribute('aria-label', name);
    }
  });

  test('should size touch targets to at least 44px', async ({ tasksPage, page }) => {
    await tasksPage.createTask({ title: `Test Mobile ${generateUnique()}`, description: 'Touch' });

    for (const name of ['View details', 'Edit task', 'Delete task', 'Mark as completed']) {
      const button = page.getByRole('button', { name });
      await expect(button).toBeVisible();
      const box = await button.boundingBox();
      expect(box, `${name} bounding box`).not.toBeNull();
      expect(box!.width, `${name} width`).toBeGreaterThanOrEqual(MIN_TOUCH_TARGET);
      expect(box!.height, `${name} height`).toBeGreaterThanOrEqual(MIN_TOUCH_TARGET);
    }
  });

  test('should not overflow with a long unbroken task title', async ({ tasksPage, page }) => {
    const title = generateUnique('Test').padEnd(80, 'x');
    expect(title).toHaveLength(80);
    await tasksPage.createTask({ title, description: 'Long title' });

    await expectNoHorizontalOverflow(page);
  });

  test('should fit the empty and filtered-empty states', async ({ tasksPage, page }) => {
    await expect(page.getByText('No tasks found')).toBeVisible();
    await expectNoHorizontalOverflow(page);

    // A task makes the list non-empty, so the next empty state is caused by the filter alone
    await tasksPage.createTask({ title: `Test Filter ${generateUnique()}`, description: 'Filter' });
    await expect(page.getByText('No tasks found')).toBeHidden();

    await page.getByPlaceholder('Search tasks...').fill(`nomatch-${generateUnique()}`);
    await expect(page.getByText('No tasks found')).toBeVisible();
    await expect(page.getByText('Try changing your search or filter criteria')).toBeVisible();
    await expectNoHorizontalOverflow(page);
  });

  test('should swap layout on viewport resize and keep the filter', async ({ tasksPage, page }) => {
    const prefix = `Test Resize ${generateUnique()}`;
    await tasksPage.createTask({ title: prefix, description: 'Resize' });

    await page.setViewportSize({ width: 375, height: 667 });
    const pending = page.getByRole('button', { name: 'Pending' });
    const search = page.getByPlaceholder('Search tasks...');
    await pending.click();
    await search.fill(prefix);
    await expect(page.getByTestId('task-card')).toHaveCount(1);

    await page.setViewportSize({ width: 1024, height: 768 });
    await expect(page.locator('table')).toBeVisible();
    await expect(page.getByTestId('task-card')).toHaveCount(0);
    await expect(search).toHaveValue(prefix);
    await expect(pending).toHaveClass(/btn-primary/);

    await page.setViewportSize({ width: 375, height: 667 });
    await expect(page.getByTestId('task-card')).toHaveCount(1);
  });

  test('should fit the delete modal and let the user cancel', async ({ tasksPage, page }) => {
    await tasksPage.createTask({ title: `Test Modal ${generateUnique()}`, description: 'Modal' });

    await page.getByRole('button', { name: 'Delete task' }).click();
    const modal = page.locator('.modal.show');
    await expect(modal).toBeVisible();

    const cancel = modal.getByRole('button', { name: 'Cancel' });
    const confirm = modal.getByRole('button', { name: 'Delete', exact: true });
    await expectInsideViewport(page, cancel);
    await expectInsideViewport(page, confirm);

    await cancel.click();
    await expect(modal).toBeHidden();
  });

  test('should reach logout from the collapsed navbar', async ({ page }) => {
    await page.getByRole('button', { name: 'Toggle navigation' }).click();
    await page.getByRole('button', { name: 'Logout' }).click();

    await expect(page).toHaveURL(/\/login$/);
  });
});
