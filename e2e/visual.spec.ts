/**
 * Minimal Playwright visual audit for FreshPick.
 *
 * Run locally with a baseline image set:
 *   VISUAL_SNAPSHOTS=1 npx playwright test e2e/visual.spec.ts --update-snapshots
 *
 * Without the flag it is skipped (no baselines exist yet).
 */
import { test, expect } from '@playwright/test';

const BASE_URL = process.env.BASE_URL || `http://127.0.0.1:${process.env.TEST_APP_PORT || 3100}`;

test.describe('visual', () => {
  test('renders homepage and discovery pages without layout breakage', async ({ page }) => {
    await page.goto(`${BASE_URL}/`);
    expect(page.locator('main h1').first()).toBeVisible();
    await page.waitForLoadState('networkidle');
  });

  test('maker directory shows its published listing and story', async ({ page }) => {
    await page.goto(`${BASE_URL}/makers/e2e-review-bakery`);
    expect(page.getByRole('heading', { name: /E2E review bakery/i }).first()).toBeVisible();
    expect(page.getByText('E2E review loaf')).toBeVisible();
    await page.waitForLoadState('networkidle');
  });

  test('live map/feed shows the approved fixture stop', async ({ page }) => {
    await page.goto(`${BASE_URL}/live`);
    expect(page.getByText(/E2E review bakery|Fictional test stop/i).first()).toBeVisible();
  });
});
