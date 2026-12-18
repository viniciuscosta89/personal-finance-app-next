import { expect, test } from '@playwright/test';

// Mirrors `src/consts/navigation.ts`. That module can't be imported here: it
// pulls in the Phosphor icon components, which Playwright's loader can't run.
const NAVIGATION_ITEMS = [
  { href: '/', label: 'Overview' },
  { href: '/transactions', label: 'Transactions' },
  { href: '/budgets', label: 'Budgets' },
  { href: '/pots', label: 'Pots' },
  { href: '/recurring-bills', label: 'Recurring Bills' },
] as const;

// Each test gets its own browser context (Playwright's default `page`
// fixture), so IndexedDB always starts empty.
test.use({ viewport: { width: 1440, height: 900 } });

const sidebar = (page: import('@playwright/test').Page) =>
  page.locator('[data-sidebar="sidebar"]');

test('navigates every route through the sidebar', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Overview');

  for (const item of [...NAVIGATION_ITEMS.slice(1), NAVIGATION_ITEMS[0]]) {
    await sidebar(page)
      .getByRole('link', { name: item.label, exact: true })
      .click();
    await expect(page).toHaveURL(item.href);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      item.label,
    );
  }
});

test('navigates with the keyboard', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Overview');

  for (const label of ['Transactions', 'Budgets', 'Recurring Bills']) {
    const item = NAVIGATION_ITEMS.find((i) => i.label === label);
    if (!item) {
      throw new Error(`Unknown navigation item ${label}`);
    }
    const link = sidebar(page).getByRole('link', { name: label, exact: true });

    // Start from the top of the document, then Tab until the link is focused.
    await page.locator('body').focus();
    let focused = false;
    for (let i = 0; i < 20 && !focused; i++) {
      await page.keyboard.press('Tab');
      focused = await link.evaluate((el) => el === document.activeElement);
    }
    await expect(link).toBeFocused();

    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(item.href);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(label);
  }
});

test('shows the seeded balance and keeps it after a reload', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') {
      errors.push(message.text());
    }
  });

  await page.goto('/');

  const currentBalance = page.getByRole('article', { name: 'Current Balance' });
  await expect(currentBalance).toContainText('$4,836.00');
  await expect(page.getByRole('article', { name: 'Income' })).toContainText(
    '$3,814.25',
  );
  await expect(page.getByRole('article', { name: 'Expenses' })).toContainText(
    '$1,700.50',
  );
  // Sum of the seeded pots (159 + 110 + 110 + 10 + 531).
  await expect(page.getByText('$920.00')).toBeVisible();

  // The seed was written to IndexedDB.
  const databases = await page.evaluate(async () =>
    (await indexedDB.databases()).map((db) => db.name),
  );
  expect(databases).toContain('fate');

  // TODO: once the Pots UI exists, deposit into a pot before reloading and
  // assert the changed balance. As is, this would also pass if the store
  // were re-seeded on every load instead of restored from IndexedDB.
  await page.reload();
  await expect(currentBalance).toContainText('$4,836.00');
  expect(errors).toEqual([]);
});
