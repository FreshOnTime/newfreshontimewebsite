import { test, expect } from '@playwright/test';

const MAKER_HANDLE = 'e2e-review-bakery';

test.describe('maker discovery fixtures', () => {
  test('homepage search submits into the discovery feed', async ({ page }) => {
    await page.goto('/');
    await page.locator('input[name="q"]').fill('bakery');
    await page.getByRole('button', { name: 'Search FreshPick' }).click();
    await expect(page).toHaveURL(/\/discover\?q=bakery/);
    await expect(page.locator('main h1').first()).toBeVisible();
  });

  test('directory lists the published fixture maker', async ({ page }) => {
    await page.goto('/makers');
    await expect(page.getByText('E2E review bakery').first()).toBeVisible();
  });

  test('maker profile exposes its published listings and story', async ({ page }) => {
    await page.goto(`/makers/${MAKER_HANDLE}`);
    await expect(page.getByRole('heading', { name: /E2E review bakery/i }).first()).toBeVisible();
    await expect(page.getByText('E2E review loaf').first()).toBeVisible();

    await page.goto(`/makers/${MAKER_HANDLE}/stories/e2e-review-story`);
    await expect(page.getByRole('heading', { name: /e2e test kitchen/i }).first()).toBeVisible();
  });

  test('live map/feed shows the approved fixture stop', async ({ page }) => {
    await page.goto('/live');
    await expect(page.getByText(/E2E review bakery|Fictional test stop/i).first()).toBeVisible();
  });

  test('editorial event detail is published', async ({ page }) => {
    const response = await page.goto('/experiences/events/e2e-review-event');
    expect(response!.status()).toBeLessThan(400);
    await expect(page.getByText(/E2E review food event/i).first()).toBeVisible();
  });
});
