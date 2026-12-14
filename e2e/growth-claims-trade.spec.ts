import { expect, test, type Page } from '@playwright/test';
import { AUTH_FILES, FIXTURES } from './helpers/fixtures';
import {
  createFoodRequest,
  expectApiError,
  futureDateInput,
  getBusinessGrowth,
  postCustomerAction,
  uniqueTitle,
} from './helpers/growth';
import { currentUserId, withApi } from './helpers/session';

function requestCard(page: Page, title: string) {
  return page.locator('article').filter({
    has: page.getByRole('heading', { name: title, exact: true }),
  });
}

test.describe('anonymous claim access', () => {
  test('E2E-GC-01 asks an anonymous visitor to sign in', async ({ page }) => {
    await page.goto('/claims');
    await expect(page.getByRole('heading', { name: 'Business claims' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Sign in' })).toBeVisible();
    await expect(page.getByText('Sign in to continue.')).toBeVisible();
  });
});

test.describe('claim journeys', () => {
  test.use({ storageState: AUTH_FILES.customerB });

  test('E2E-GC-02 resubmits evidence for a rejected claim', async ({ page }) => {
    const name = FIXTURES.prospects.rejected.name;
    await page.goto('/claims');
    const card = page.locator('article').filter({ hasText: name });
    await expect(card).toContainText('rejected');

    await card.getByRole('link', { name: 'Resubmit evidence' }).click();
    await expect(page).toHaveURL(
      new RegExp(`/claims\\?prospect=${FIXTURES.prospects.rejected.id}`),
    );
    await page
      .getByLabel(/Evidence of business authority/)
      .fill('Fictional replacement evidence submitted through the browser test.');
    await page.getByRole('button', { name: 'Submit claim' }).click();

    await expect(page.getByText('Changes saved.', { exact: true })).toBeVisible();
    await expect(page.locator('article').filter({ hasText: name })).toContainText('pending');
    await expect(page.locator('article').filter({ hasText: name })).toHaveCount(1);
  });

  test('E2E-GC-03 keeps a pending claim idempotent', async ({ page }) => {
    const name = FIXTURES.prospects.pending.name;
    await page.goto(`/claims?prospect=${encodeURIComponent(FIXTURES.prospects.pending.id)}`);
    await page
      .getByLabel(/Evidence of business authority/)
      .fill('Fictional duplicate evidence for an already pending claim.');
    await page.getByRole('button', { name: 'Submit claim' }).click();

    await expect(page.getByText('Changes saved.', { exact: true })).toBeVisible();
    await expect(page.locator('article').filter({ hasText: name })).toContainText('pending');
    await expect(page.locator('article').filter({ hasText: name })).toHaveCount(1);
  });

  test('E2E-GC-04 blocks a claim when verified ownership already exists', async ({ page }) => {
    const name = FIXTURES.prospects.verified.name;
    await page.goto(`/claims?prospect=${encodeURIComponent(FIXTURES.prospects.verified.id)}`);
    await page
      .getByLabel(/Evidence of business authority/)
      .fill('Fictional attempt to claim an already verified business.');
    await page.getByRole('button', { name: 'Submit claim' }).click();

    await expect(
      page.getByRole('alert').filter({
        hasText: 'This listing already has verified ownership. Contact support for a dispute.',
      }),
    ).toBeVisible();
    await expect(page.locator('article').filter({ hasText: name })).toContainText('verified');
  });

  test('E2E-GC-05 creates a claim for an unclaimed public prospect', async ({ page }) => {
    const name = FIXTURES.prospects.open.name;
    await page.goto(`/claims?prospect=${encodeURIComponent(FIXTURES.prospects.open.id)}`);
    await page
      .getByLabel(/Evidence of business authority/)
      .fill('Fictional first-time evidence for an open public prospect.');
    await page.getByRole('button', { name: 'Submit claim' }).click();

    await expect(page.getByText('Changes saved.', { exact: true })).toBeVisible();
    await expect(page.locator('article').filter({ hasText: name })).toContainText('pending');
    await expect(page.locator('article').filter({ hasText: name })).toHaveCount(1);
  });

  test('E2E-GC-06 does not expose another account claim', async ({ page }) => {
    await page.goto('/claims');
    await expect(page.getByRole('heading', { name: 'Your claims' })).toBeVisible();
    await expect(page.getByText(FIXTURES.prospects.adminReview.name)).toHaveCount(0);
    await expect(page.getByText(FIXTURES.prospects.adminReject.name)).toHaveCount(0);
  });

  test('E2E-GC-private rejects a claim against a private prospect', async ({ page }) => {
    await page.goto(
      `/claims?prospect=${encodeURIComponent(FIXTURES.prospects.private.id)}`,
    );
    await expect(page.getByRole('heading', { name: 'Business claims' })).toBeVisible();
    await expect(page.getByText(FIXTURES.prospects.private.name)).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Submit claim' })).toHaveCount(0);

    const accountId = await currentUserId(page.request);
    const response = await postCustomerAction(page.request, {
      action: 'claim',
      accountId,
      prospectId: FIXTURES.prospects.private.id,
      evidence: 'Fictional private-prospect claim attempt that must be rejected.',
    });
    await expectApiError(response, 404, 'Listing unavailable.');
  });
});

test.describe('trade discovery', () => {
  test.use({ storageState: AUTH_FILES.customerB });

  test('E2E-GC-07 filters trade listings by search, town, quantity, price and lead time', async ({ page }) => {
    await page.goto('/trade');
    await expect(page.getByRole('heading', { name: 'Source food directly.' })).toBeVisible();
    await page.getByLabel('Search wholesale offerings').fill(FIXTURES.businessA.itemName);
    await page.getByLabel('Town or area').fill(FIXTURES.businessA.town);
    await page.getByLabel('Order quantity').fill('10');
    await page.getByLabel('Max unit price (LKR)').fill('600');
    await page.getByLabel('Max lead days').fill('3');
    await page.getByLabel('Sort').selectOption('price');
    await page.locator('form[action="/trade"]').getByRole('button', { name: 'Search', exact: true }).click();

    await expect(page).toHaveURL(/\/trade\?/);
    await expect(page).toHaveURL(/q=E2E\+growth\+loaf/);
    await expect(page).toHaveURL(/area=Test\+town/);
    await expect(page).toHaveURL(/quantity=10/);
    await expect(page).toHaveURL(/maxPrice=600/);
    await expect(page).toHaveURL(/maxLead=3/);
    await expect(page).toHaveURL(/sort=price/);

    const card = page.locator('article').filter({ hasText: FIXTURES.businessA.itemName });
    await expect(card).toHaveCount(1);
    await expect(card).toContainText('Minimum 10 loaves');
    await expect(card).toContainText('3 day lead time');
    await expect(card).toContainText('Indicative Rs. 450');
    await expect(card).toContainText(FIXTURES.businessA.name);
  });

  test('E2E-GC-08 reports no matches instead of failing on an impossible price filter', async ({ page }) => {
    await page.goto('/trade?q=E2E+growth+loaf&maxPrice=400');
    await expect(
      page.getByText('No matching wholesale offerings. Try broader requirements.'),
    ).toBeVisible();
  });

  test('E2E-GC-invalid filters coerce bad values without a server error', async ({ page }) => {
    const response = await page.goto(
      '/trade?quantity=-5&maxPrice=abc&maxLead=-1&sort=bad&page=9999',
    );
    expect(response?.status()).toBe(200);
    await expect(page.getByRole('heading', { name: 'Source food directly.' })).toBeVisible();
    await expect(page.getByText('Wholesale listings are temporarily unavailable.')).toHaveCount(0);
    await expect(page.locator('main')).toBeVisible();
  });

  test('E2E-GC-unpriced shows price on request but excludes the listing from a price filter', async ({ page }) => {
    const name = FIXTURES.businessA.unpricedItemName;
    await page.goto(`/trade?q=${encodeURIComponent(name)}`);
    const card = page.locator('article').filter({ hasText: name });
    await expect(card).toHaveCount(1);
    await expect(card).toContainText('Price on request');

    await page.goto(`/trade?q=${encodeURIComponent(name)}&maxPrice=1000`);
    await expect(
      page.getByText('No matching wholesale offerings. Try broader requirements.'),
    ).toBeVisible();
  });

  test('E2E-GC-15 paginates without repeating a listing across pages', async ({ page }) => {
    await page.goto('/trade?page=1');
    const firstPage = await page.locator('article h2').allTextContents();
    expect(firstPage.length).toBeGreaterThan(0);

    await page.goto('/trade?page=2');
    const secondPage = await page.locator('article h2').allTextContents();
    expect(secondPage.length).toBeGreaterThan(0);

    const repeated = secondPage.filter((name) => firstPage.includes(name));
    expect(
      repeated,
      'A wholesale listing must not appear on two consecutive result pages',
    ).toHaveLength(0);
  });

  test('E2E-GC-09 creates a wholesale request from a trade listing', async ({ page }) => {
    const title = uniqueTitle('Wholesale request');
    await page.goto(`/trade?q=${encodeURIComponent(FIXTURES.businessA.itemName)}`);
    const listing = page.locator('article').filter({ hasText: FIXTURES.businessA.itemName });
    await expect(listing).toHaveCount(1);
    await listing.getByRole('link', { name: 'Request quotation' }).click();

    await expect(page).toHaveURL(/\/requests\?kind=wholesale/);
    await expect(page).toHaveURL(new RegExp(`supplier=${FIXTURES.businessA.id}`));
    await expect(page).toHaveURL(new RegExp(`item=${FIXTURES.businessA.itemId}`));
    await expect(page.getByLabel('Title')).toHaveValue(FIXTURES.businessA.itemName);
    await expect(page.getByLabel('Quantity')).toHaveValue('10');
    await expect(
      page.getByText(
        new RegExp(`Minimum 10 loaves .* 3 day lead time .* Rs\\. 450 per unit`),
      ),
    ).toBeVisible();

    await page.getByLabel('Title').fill(title);
    await page
      .getByLabel('Requirement')
      .fill('Fictional wholesale requirement created from the public trade listing.');
    await page.getByLabel('Needed by').fill(futureDateInput(5));
    await page.getByRole('button', { name: 'Send request', exact: true }).click();

    await expect(page.getByText('Changes saved.', { exact: true })).toBeVisible();
    const card = requestCard(page, title);
    await expect(card.locator('[data-status]')).toHaveText('open');
    await expect(card).toContainText('wholesale');
    await expect(card).toContainText('Wholesale offering: E2E growth loaf');
    await expect(card).toContainText('Minimum: 10 loaves');
    await expect(card).toContainText('Lead time: 3 day(s)');
  });
});

test.describe('free-plan trade limit', () => {
  test.use({ storageState: AUTH_FILES.limitBusiness });

  test('E2E-GC-10 refuses a fourth published listing on the free plan', async ({ page }) => {
    await page.goto('/profile/growth');
    await expect(page.getByRole('heading', { name: 'Growth & trade studio' })).toBeVisible();
    await expect(page.getByText('Business plan: free')).toBeVisible();
    const item = page.locator('details').filter({
      has: page.locator('summary', { hasText: `${FIXTURES.limitBusiness.item4Name} · Not published` }),
    });
    await expect(item).toBeVisible();
    await item.locator('summary').click();
    await item.getByLabel('Publish on FreshPick Trade').check();
    await item.getByRole('button', { name: 'Save wholesale offering' }).click();

    await expect(
      page.getByRole('alert').filter({ hasText: 'Your current plan listing limit is reached.' }),
    ).toBeVisible();
    await withApi(AUTH_FILES.limitBusiness, async (api) => {
      const data = await getBusinessGrowth(api);
      const row = data.items.find((entry) => entry.id === FIXTURES.limitBusiness.item4Id);
      expect(row?.wholesale?.published).toBe(false);
      expect(data.tradeLimit).toBe(3);
    });
  });

  test('E2E-GC-11 keeps another business request out of the workspace', async ({ page }) => {
    const title = uniqueTitle('Other business request');
    await withApi(AUTH_FILES.customerA, (api) =>
      createFoodRequest(api, { title, supplierId: FIXTURES.businessA.id }),
    );

    await page.goto('/profile/growth');
    await expect(page.getByRole('heading', { name: 'Growth & trade studio' })).toBeVisible();
    await expect(page.getByText(title)).toHaveCount(0);
  });
});

test.describe('free-plan publishing', () => {
  test.use({ storageState: AUTH_FILES.businessB });

  test('E2E-GC-17 publishes a second offering within the free limit', async ({ page }) => {
    const name = FIXTURES.businessB.secondItemName;
    await page.goto('/profile/growth');
    await expect(page.getByRole('heading', { name: 'Growth & trade studio' })).toBeVisible();
    await expect(page.getByText('Business plan: free')).toBeVisible();

    const item = page.locator('details').filter({
      has: page.locator('summary', { hasText: `${name} · Not published` }),
    });
    await expect(item).toBeVisible();
    await item.locator('summary').click();
    await item.getByLabel('Publish on FreshPick Trade').check();
    await item.getByRole('button', { name: 'Save wholesale offering' }).click();

    await expect(page.getByText('Changes saved.', { exact: true })).toBeVisible();
    const data = await withApi(AUTH_FILES.businessB, (api) => getBusinessGrowth(api));
    const row = data.items.find((entry) => entry.id === FIXTURES.businessB.secondItemId);
    expect(row?.wholesale?.published).toBe(true);

    await page.goto(`/trade?q=${encodeURIComponent(name)}`);
    const listing = page.locator('article').filter({ hasText: name });
    await expect(listing).toHaveCount(1);
    await expect(listing).toContainText(FIXTURES.businessB.name);
  });
});

test.describe('expired paid plan', () => {
  test.use({ storageState: AUTH_FILES.expiredBusiness });

  test('E2E-GC-19 falls back to free limits after a paid plan expires', async ({ page }) => {
    const name = FIXTURES.expiredBusiness.item4Name;
    await page.goto('/profile/growth');
    await expect(page.getByRole('heading', { name: 'Growth & trade studio' })).toBeVisible();
    await expect(page.getByText('Business plan: free')).toBeVisible();
    await expect(page.getByText('Published wholesale listing limit: 3')).toBeVisible();

    const item = page.locator('details').filter({
      has: page.locator('summary', { hasText: `${name} · Not published` }),
    });
    await expect(item).toBeVisible();
    await item.locator('summary').click();
    await item.getByLabel('Publish on FreshPick Trade').check();
    await item.getByRole('button', { name: 'Save wholesale offering' }).click();

    await expect(
      page.getByRole('alert').filter({ hasText: 'Your current plan listing limit is reached.' }),
    ).toBeVisible();
    const data = await withApi(AUTH_FILES.expiredBusiness, (api) => getBusinessGrowth(api));
    const row = data.items.find((entry) => entry.id === FIXTURES.expiredBusiness.item4Id);
    expect(data.tier).toBe('free');
    expect(data.tradeLimit).toBe(3);
    expect(row?.wholesale?.published).toBe(false);
  });
});
