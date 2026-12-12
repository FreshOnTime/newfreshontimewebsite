import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const AUDITED_PAGES = ['/', '/discover', '/makers', '/live', '/auth/login'];

test.describe('accessibility', () => {
  for (const path of AUDITED_PAGES) {
    test(`${path} has no critical or serious axe violations`, async ({ page }) => {
      await page.goto(path, { waitUntil: 'domcontentloaded' });
      await expect(page.locator('main')).toBeVisible();

      const results = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa'])
        .analyze();

      const blocking = results.violations.filter(
        (violation) => violation.impact === 'critical' || violation.impact === 'serious',
      );

      expect(
        blocking.map((violation) => ({
          id: violation.id,
          impact: violation.impact,
          nodes: violation.nodes.map((node) => node.target).slice(0, 3),
        })),
      ).toEqual([]);
    });
  }
});
