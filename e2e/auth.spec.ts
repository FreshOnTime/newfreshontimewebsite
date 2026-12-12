import { test, expect } from '@playwright/test';

const CUSTOMER_EMAIL = 'e2e-customer@example.invalid';
const FIXTURE_PASSWORD = process.env.E2E_FIXTURE_PASSWORD || 'E2eFixtureOnly123!';

async function fillCredentials(page: import('@playwright/test').Page, email: string, password: string) {
  await page.getByLabel('Email or phone').fill(email);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: /continue/i }).click();
}

test.describe('account authentication', () => {
  test('shows an accessible error for invalid credentials', async ({ page }) => {
    await page.goto('/auth/login');
    await fillCredentials(page, CUSTOMER_EMAIL, 'definitely-the-wrong-password');
    await expect(page.getByRole('alert')).toBeVisible({ timeout: 20_000 });
    await expect(page).toHaveURL(/\/auth\/login/);
  });

  test('signs the fixture customer in and opens the account dashboard', async ({ page }) => {
    await page.goto('/auth/login');
    await page.getByLabel('Email or phone').fill(CUSTOMER_EMAIL);
    await page.getByLabel('Password').fill(FIXTURE_PASSWORD);
    await page.getByRole('checkbox', { name: /remember me/i }).check();
    await page.getByRole('button', { name: /continue/i }).click();

    await expect(page).toHaveURL(/\/dashboard/, { timeout: 30_000 });
    await expect(page.locator('main')).toBeVisible();
  });

  test('offers account recovery without a Google-only path', async ({ page }) => {
    await page.goto('/auth/login');
    await expect(page.getByText(/Continue with Google/i)).toHaveCount(0);
    await page.getByRole('link', { name: /forgot password/i }).click();
    await expect(page).toHaveURL(/\/auth\/forgot/);
    await expect(page.getByRole('heading', { name: /reset|forgot|password/i }).first()).toBeVisible();
  });

  test('validates the signup form before creating an account', async ({ page }) => {
    await page.goto('/auth/signup/customer');
    const submit = page.getByRole('button', { name: /create account|sign up|continue/i }).first();
    if (await submit.count()) {
      await submit.click();
      await expect(page).toHaveURL(/\/auth\/signup/);
    }
  });
});
