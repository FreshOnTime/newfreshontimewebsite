import { expect, test } from '@playwright/test';
import { AUTH_FILES, BASE_URL, FIXTURES } from './helpers/fixtures';
import {
  expectApiError,
  futureDateInput,
  getAdminGrowth,
  getBusinessGrowth,
  postAdminAction,
  postBusinessAction,
} from './helpers/growth';
import { currentUserId, withApi } from './helpers/session';

test.describe('admin access guards', () => {
  test('E2E-GA-01 redirects an anonymous visitor and rejects the admin API', async ({ page }) => {
    await page.goto('/admin/growth');
    await expect(page).toHaveURL(/\/auth\/login/);
    const response = await page.request.get('/api/admin/growth');
    expect(response.status()).toBe(401);
  });

  test.describe('customer role', () => {
    test.use({ storageState: AUTH_FILES.customerA });

    test('E2E-GA-02 sends a customer away from the admin workspace', async ({ page }) => {
      await page.goto('/admin/growth');
      await expect(page).toHaveURL(`${BASE_URL}/`, { timeout: 20_000 });
      const response = await page.request.get('/api/admin/growth');
      expect(response.status()).toBe(403);
    });
  });

  test.describe('business role', () => {
    test.use({ storageState: AUTH_FILES.businessA });

    test('E2E-GA-business sends a business away from the admin workspace', async ({ page }) => {
      await page.goto('/admin/growth');
      await expect(page).toHaveURL(`${BASE_URL}/`, { timeout: 20_000 });
      const response = await page.request.get('/api/admin/growth');
      expect(response.status()).toBe(403);
    });
  });
});

test.describe('admin growth operations', () => {
  test.use({ storageState: AUTH_FILES.admin });

  test('E2E-GA-03 verifies a pending claim, removes it from the queue and writes an audit record', async ({ page }) => {
    const name = FIXTURES.prospects.adminReview.name;
    const before = await getAdminGrowth(page.request);
    const claim = before.claims.find((row) => row.prospect.name === name);
    expect(claim, `Seeded pending claim "${name}" was not returned`).toBeTruthy();

    await page.goto('/admin/growth');
    await expect(page.getByRole('heading', { name: 'Growth operations' })).toBeVisible();
    const article = page.locator('article').filter({ hasText: name });
    await expect(article).toHaveCount(1);
    await article.getByLabel('Decision').selectOption('verified');
    await article.getByLabel('Review notes').fill('Fictional ownership confirmed through isolated test evidence.');
    await article
      .getByRole('checkbox', { name: /Independently verified authority through official channels/ })
      .check();
    await article.getByRole('button', { name: 'Record review' }).click();

    await expect(page.getByText('Changes saved.', { exact: true })).toBeVisible();
    await expect(page.locator('article').filter({ hasText: name })).toHaveCount(0);
    const after = await getAdminGrowth(page.request);
    expect(after.claims.some((row) => row.id === claim!.id)).toBeFalsy();

    const auditResponse = await page.request.get(
      '/api/admin/activities?resourceType=growth_platform&limit=100',
    );
    expect(auditResponse.ok()).toBeTruthy();
    const audit = (await auditResponse.json()) as {
      activities: Array<{
        log?: { action?: string; resourceId?: string; resourceType?: string };
      }>;
    };
    const claimAudits = audit.activities.filter(
      (row) =>
        row.log?.action === 'growth_claim' &&
        row.log?.resourceId === claim!.id &&
        row.log?.resourceType === 'growth_platform',
    );
    expect(claimAudits).toHaveLength(1);
  });

  test('E2E-GA-04 rejects a pending claim after recording review notes', async ({ page }) => {
    const name = FIXTURES.prospects.adminReject.name;
    const before = await getAdminGrowth(page.request);
    const claim = before.claims.find((row) => row.prospect.name === name);
    expect(claim, `Seeded pending claim "${name}" was not returned`).toBeTruthy();

    await page.goto('/admin/growth');
    await expect(page.getByRole('heading', { name: 'Growth operations' })).toBeVisible();
    const article = page.locator('article').filter({ hasText: name });
    await article.getByLabel('Decision').selectOption('rejected');
    await article.getByLabel('Review notes').fill('Fictional evidence could not be independently verified.');
    await article.getByRole('button', { name: 'Record review' }).click();

    await expect(page.getByText('Changes saved.', { exact: true })).toBeVisible();
    await expect(page.locator('article').filter({ hasText: name })).toHaveCount(0);
    const after = await getAdminGrowth(page.request);
    expect(after.claims.some((row) => row.id === claim!.id)).toBeFalsy();
  });

  test('E2E-GA-05 prevents two pending claims for the same prospect from both being verified', async ({ page }) => {
    const name = FIXTURES.prospects.duplicate.name;
    const before = await getAdminGrowth(page.request);
    const duplicates = before.claims.filter((row) => row.prospect.name === name);
    expect(duplicates, 'Seed should provide two pending claims for the same prospect').toHaveLength(2);

    await page.goto('/admin/growth');
    await expect(page.getByRole('heading', { name: 'Growth operations' })).toBeVisible();
    const articles = page.locator('article').filter({ hasText: name });
    await expect(articles).toHaveCount(2);

    await articles.first().getByLabel('Decision').selectOption('verified');
    await articles.first().getByLabel('Review notes').fill('First fictional duplicate claim verification.');
    await articles
      .first()
      .getByRole('checkbox', { name: /Independently verified authority through official channels/ })
      .check();
    await articles.first().getByRole('button', { name: 'Record review' }).click();
    await expect(page.getByText('Changes saved.', { exact: true })).toBeVisible();
    await expect(articles).toHaveCount(1);

    await articles.first().getByLabel('Decision').selectOption('verified');
    await articles.first().getByLabel('Review notes').fill('Second fictional duplicate claim verification.');
    await articles
      .first()
      .getByRole('checkbox', { name: /Independently verified authority through official channels/ })
      .check();
    await articles.first().getByRole('button', { name: 'Record review' }).click();

    // P-BUG candidate: the database has no one-verified-claim-per-prospect
    // constraint. If this assertion fails, the second claim was verified too.
    await expect(
      page.getByRole('alert').filter({ hasText: 'Review conflict or missing confirmation.' }),
    ).toBeVisible();
    await expect(articles).toHaveCount(1);
  });

  test('E2E-GC-confirm refuses to verify a claim without explicit confirmation', async ({ page }) => {
    const name = FIXTURES.prospects.adminStale.name;
    const before = await getAdminGrowth(page.request);
    const claim = before.claims.find((row) => row.prospect.name === name);
    expect(claim, `Seeded pending claim "${name}" was not returned`).toBeTruthy();

    await page.goto('/admin/growth');
    await expect(page.getByRole('heading', { name: 'Growth operations' })).toBeVisible();
    const article = page.locator('article').filter({ hasText: name });
    await expect(article).toHaveCount(1);
    await article.getByLabel('Decision').selectOption('verified');
    await article
      .getByLabel('Review notes')
      .fill('Fictional verification attempt without the confirmation checkbox.');
    await article.getByRole('button', { name: 'Record review' }).click();

    await expect(
      page.getByRole('alert').filter({ hasText: 'Review conflict or missing confirmation.' }),
    ).toBeVisible();
    await expect(article).toHaveCount(1);
    const after = await getAdminGrowth(page.request);
    expect(after.claims.find((row) => row.id === claim!.id)?.status).toBe('pending');
  });

  test('E2E-GC-admin-stale rejects a stale admin claim version', async ({ page }) => {
    const name = FIXTURES.prospects.adminStale.name;
    const before = await getAdminGrowth(page.request);
    const claim = before.claims.find((row) => row.prospect.name === name);
    expect(claim, `Seeded pending claim "${name}" was not returned`).toBeTruthy();

    const response = await postAdminAction(page.request, {
      action: 'claim',
      id: claim!.id,
      version: new Date(0).toISOString(),
      decision: 'verified',
      notes: 'Fictional stale review that must not overwrite the pending claim.',
      confirmed: true,
    });
    await expectApiError(response, 409, 'Review conflict or missing confirmation.');

    const after = await getAdminGrowth(page.request);
    expect(after.claims.find((row) => row.id === claim!.id)?.status).toBe('pending');
  });

  test('E2E-GA-06 sets a paid entitlement and exposes the updated tier', async ({ page }) => {
    const name = FIXTURES.planBusiness.name;
    const reset = await postAdminAction(page.request, {
      action: 'plan',
      supplierId: FIXTURES.planBusiness.id,
      tier: 'free',
      expiresAt: null,
      notes: 'Reset the fictional entitlement before this browser check.',
    });
    expect(reset.ok()).toBeTruthy();
    const before = await getAdminGrowth(page.request);
    const plan = before.plans.find((row) => row.name === name);
    expect(plan, `Seeded business "${name}" was not returned`).toBeTruthy();
    expect(plan!.growthPlan?.tier || 'free').toBe('free');

    await page.goto('/admin/growth');
    await expect(page.getByRole('heading', { name: 'Growth operations' })).toBeVisible();
    const entitlements = page.locator('section').filter({ has: page.getByRole('heading', { name: 'Manual business entitlements' }) });
    await entitlements.locator('select[name="supplier"]').selectOption(FIXTURES.planBusiness.id);
    await entitlements.getByLabel('Tier', { exact: true }).selectOption('growth');
    await entitlements.getByLabel('Expiry for paid tiers', { exact: true }).fill(futureDateInput(30));
    await entitlements
      .getByLabel('Reason / verified payment reference (no card data)', { exact: true })
      .fill('Fictional verified payment reference for an isolated browser test.');
    await entitlements.getByRole('button', { name: 'Set entitlement', exact: true }).click();

    await expect(page.getByText('Changes saved.', { exact: true })).toBeVisible();
    const after = await getAdminGrowth(page.request);
    const updated = after.plans.find((row) => row.name === name);
    expect(updated?.growthPlan?.tier).toBe('growth');
    expect(updated?.growthPlan?.expiresAt).toBeTruthy();
    await expect(
      page.locator('select[name="supplier"] option').filter({ hasText: `${name} · growth` }),
    ).toBeAttached();
  });

  test('E2E-GA-07 restricts and restores a wholesale listing', async ({ page }) => {
    const itemName = FIXTURES.moderationBusiness.itemName;
    const itemId = FIXTURES.moderationBusiness.itemId;
    const existing = await getAdminGrowth(page.request);
    const current = existing.trade.find((row) => row.item.name === itemName);
    expect(current, `Seeded trade listing "${itemName}" was not returned`).toBeTruthy();
    if (current!.blocked) {
      const restored = await postAdminAction(page.request, {
        action: 'moderateTrade',
        itemId,
        blocked: false,
        notes: 'Clear a fictional restriction left by an earlier attempt.',
      });
      expect(restored.ok()).toBeTruthy();
    }
    if (!current!.published || current!.blocked) {
      const republished = await withApi(AUTH_FILES.moderationBusiness, async (api) => {
        const accountId = await currentUserId(api);
        const response = await postBusinessAction(api, {
          action: 'wholesale',
          accountId,
          itemId,
          moq: 4,
          unit: 'loaves',
          unitPrice: 650,
          leadDays: 1,
          terms: 'Fictional moderation fixture terms.',
          published: true,
        });
        return response.ok();
      });
      expect(republished).toBeTruthy();
    }
    const before = await getAdminGrowth(page.request);
    const listing = before.trade.find((row) => row.item.name === itemName);
    expect(listing, `Seeded trade listing "${itemName}" was not returned`).toBeTruthy();
    expect(listing!.published).toBe(true);
    expect(listing!.blocked).toBe(false);

    await page.goto('/admin/growth');
    await expect(page.getByRole('heading', { name: 'Growth operations' })).toBeVisible();
    const article = page.locator('article').filter({ has: page.getByRole('heading', { name: `${itemName} ·`, exact: false }) });
    await expect(article).toHaveCount(1);
    await article.getByLabel('Reason', { exact: true }).fill('Fictional moderation reason for an isolated browser test.');
    await article.getByRole('button', { name: 'Restrict listing' }).click();

    await expect(page.getByText('Changes saved.', { exact: true })).toBeVisible();
    let after = await getAdminGrowth(page.request);
    let row = after.trade.find((entry) => entry.item.name === itemName);
    expect(row?.published).toBe(false);
    expect(row?.blocked).toBe(true);

    const blockedPublish = await withApi(AUTH_FILES.moderationBusiness, async (api) => {
      const accountId = await currentUserId(api);
      const response = await postBusinessAction(api, {
        action: 'wholesale',
        accountId,
        itemId: FIXTURES.moderationBusiness.itemId,
        moq: 4,
        unit: 'loaves',
        unitPrice: 650,
        leadDays: 1,
        terms: 'Fictional owner republish attempt while the listing is restricted.',
        published: true,
      });
      return { status: response.status(), body: await response.json() };
    });
    expect(blockedPublish.status).toBe(409);
    expect(blockedPublish.body).toEqual({ error: 'Listing restricted by FreshPick.' });

    await page.goto(`/trade?q=${encodeURIComponent(itemName)}`);
    await expect(
      page.getByText('No matching wholesale offerings. Try broader requirements.'),
    ).toBeVisible();

    await page.goto('/admin/growth');
    await expect(page.getByRole('heading', { name: 'Growth operations' })).toBeVisible();
    const restricted = page.locator('article').filter({ has: page.getByRole('heading', { name: `${itemName} ·` }) });
    await expect(restricted).toContainText('Restricted');
    await restricted.getByLabel('Reason', { exact: true }).fill('Fictional restoration reason for an isolated browser test.');
    await restricted.getByRole('button', { name: 'Restore publishing access' }).click();

    await expect(page.getByText('Changes saved.', { exact: true })).toBeVisible();
    after = await getAdminGrowth(page.request);
    row = after.trade.find((entry) => entry.item.name === itemName);
    expect(row?.blocked).toBe(false);
    expect(row?.published).toBe(false);

    const restoredPublish = await withApi(AUTH_FILES.moderationBusiness, async (api) => {
      const accountId = await currentUserId(api);
      const response = await postBusinessAction(api, {
        action: 'wholesale',
        accountId,
        itemId: FIXTURES.moderationBusiness.itemId,
        moq: 4,
        unit: 'loaves',
        unitPrice: 650,
        leadDays: 1,
        terms: 'Fictional owner republish after admin restoration.',
        published: true,
      });
      return response.status();
    });
    expect(restoredPublish).toBe(200);

    const business = await withApi(AUTH_FILES.moderationBusiness, (api) =>
      getBusinessGrowth(api),
    );
    const offering = business.items.find(
      (entry) => entry.id === FIXTURES.moderationBusiness.itemId,
    );
    expect(offering?.wholesale?.published).toBe(true);

    await page.goto(`/trade?q=${encodeURIComponent(itemName)}`);
    await expect(page.locator('article').filter({ hasText: itemName })).toHaveCount(1);
  });
});
