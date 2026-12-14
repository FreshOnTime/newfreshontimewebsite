import { expect, test } from '@playwright/test';
import { AUTH_FILES } from './helpers/fixtures';

const REDIRECTS: Array<[string, RegExp]> = [
  ['/search', /\/discover$/],
  ['/products', /\/food-products$/],
  ['/wishlist', /\/saved$/],
  ['/b2b', /\/join$/],
  ['/landing', /\/$/],
  ['/about-us', /\/about$/],
];

test.describe('public redirects', () => {
  for (const [from, to] of REDIRECTS) {
    test(`${from} lands on the current public route`, async ({ page }) => {
      const response = await page.goto(from, { waitUntil: 'domcontentloaded' });
      expect(response, `No response for ${from}`).not.toBeNull();
      expect(response!.status()).toBeLessThan(400);
      await expect(page).toHaveURL(to);
      await expect(page.locator('main')).toBeVisible();
    });
  }
});

function newsletterForm(page: import('@playwright/test').Page) {
  return page
    .getByRole('main')
    .locator('section')
    .filter({ has: page.getByRole('heading', { name: 'Good food in your inbox.' }) })
    .locator('form');
}

test.describe('newsletter', () => {
  test('keeps subscribe disabled until consent and rejects a blank address', async ({ page }) => {
    await page.goto('/newsletter');
    const form = newsletterForm(page);
    await expect(page.getByRole('heading', { name: 'The Good Food Edit.' })).toBeVisible();
    const submit = form.getByRole('button', { name: 'Subscribe for free', exact: true });
    await expect(submit).toBeDisabled();
    await form.getByLabel(/I agree to receive FreshPick’s weekly newsletter/).check();
    await expect(submit).toBeEnabled();
    await submit.click();
    await expect(page).toHaveURL(/\/newsletter$/);
    await expect(form.getByLabel('Email address')).toBeVisible();
  });

  test('reports the confirmation outcome for a fictional address', async ({ page }) => {
    await page.goto('/newsletter');
    const form = newsletterForm(page);
    await form.getByLabel('Email address').fill(`e2e-news-${Date.now()}@example.invalid`);
    await form.getByLabel(/I agree to receive FreshPick’s weekly newsletter/).check();
    await form.getByRole('button', { name: 'Subscribe for free', exact: true }).click();
    await expect(form.locator('[role="alert"], [role="status"]')).toBeVisible();
  });
});

test.describe('saved picks and following', () => {
  test('offers a signed-out visitor a local collection and a sign-in link', async ({ page }) => {
    await page.goto('/saved');
    await expect(page.getByRole('heading', { name: 'Your saved picks.' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Sign in to sync your collection' })).toHaveAttribute(
      'href',
      '/auth/login?redirect=/saved',
    );
  });

  test('opens the following feed sign-in path', async ({ page }) => {
    await page.goto('/following');
    await expect(page.getByRole('heading', { name: 'Your following feed' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Sign in to follow businesses' })).toHaveAttribute(
      'href',
      /\/auth\/login\?redirect=.*following/,
    );
  });
});

test.describe('signed-in account surfaces', () => {
  test.use({ storageState: AUTH_FILES.customerA });

  test('shows the saved collection as an account', async ({ page }) => {
    await page.goto('/saved');
    await expect(page.getByRole('heading', { name: 'Your saved picks.' })).toBeVisible();
    await expect(page.getByText('Your collection follows your account across devices.')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Sign in to sync your collection' })).toHaveCount(0);
  });

  test('shows the following feed for the signed-in account', async ({ page }) => {
    await page.goto('/following');
    await expect(page.getByRole('heading', { name: 'Your following feed' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Sign in to follow businesses' })).toHaveCount(0);
  });

  test('keeps a safe post-login destination and explains an expired session', async ({ page }) => {
    await page.goto('/auth/login?expired=1&redirect=/saved');
    await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();
    await expect(page.getByText('Your session has expired. Please sign in again.')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Create an account' })).toHaveAttribute(
      'href',
      '/auth/signup?redirect=%2Fsaved',
    );
    await page.goto('/auth/login?redirect=https://example.invalid');
    await expect(page.getByRole('link', { name: 'Create an account' })).toHaveAttribute('href', '/auth/signup');
  });
});
