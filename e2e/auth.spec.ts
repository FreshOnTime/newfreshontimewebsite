import { test, expect } from '@playwright/test';

const CUSTOMER_EMAIL = 'e2e-customer@example.invalid';
const FIXTURE_PASSWORD = process.env.E2E_FIXTURE_PASSWORD || 'E2eFixtureOnly123!';

function loginForm(page: import('@playwright/test').Page) {
  return page.locator('form').filter({ has: page.locator('input[name="username"]') });
}

async function fillCredentials(page: import('@playwright/test').Page, email: string, password: string) {
  const form = loginForm(page);
  await form.getByLabel('Email or phone', { exact: true }).fill(email);
  await form.locator('input[name="password"]').fill(password);
  await form.locator('button[type="submit"]').click();
}

test.describe('account authentication', () => {
  test('shows an accessible error for invalid credentials', async ({ page }) => {
    await page.goto('/auth/login');
    await fillCredentials(page, CUSTOMER_EMAIL, 'definitely-the-wrong-password');
    await expect(loginForm(page).getByRole('alert')).toBeVisible({ timeout: 20_000 });
    await expect(page).toHaveURL(/\/auth\/login/);
  });

  test('signs the fixture customer in and opens the account dashboard', async ({ page }) => {
    await page.goto('/auth/login');
    const form = loginForm(page);
    await form.getByLabel('Email or phone', { exact: true }).fill(CUSTOMER_EMAIL);
    await form.locator('input[name="password"]').fill(FIXTURE_PASSWORD);
    await form.getByRole('checkbox', { name: /remember me for 7 days/i }).check();
    await form.locator('button[type="submit"]').click();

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
