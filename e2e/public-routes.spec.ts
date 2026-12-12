import { test, expect } from '@playwright/test';

const ROUTES = [
  '/',
  '/discover',
  '/eat-drink',
  '/food-products',
  '/gifting',
  '/for-businesses',
  '/makers',
  '/live',
  '/food-feed',
  '/food-atlas',
  '/guides',
  '/stories',
  '/newsletter',
];

test.describe('public discovery routes', () => {
  for (const route of ROUTES) {
    test(`${route} renders without a server error`, async ({ page }) => {
      const response = await page.goto(route, { waitUntil: 'domcontentloaded' });
      expect(response, `No response for ${route}`).not.toBeNull();
      expect(response!.status(), `Unexpected status for ${route}`).toBeLessThan(400);
      await expect(page.locator('main')).toBeVisible();
      await expect(page.locator('main h1').first()).toBeVisible();
    });
  }

  test('legacy commerce URLs redirect into the current discovery experience', async ({ page }) => {
    const response = await page.goto('/checkout', { waitUntil: 'domcontentloaded' });
    expect(response!.status()).toBeLessThan(400);
    await expect(page).toHaveURL(/\/makers/);
  });
});
