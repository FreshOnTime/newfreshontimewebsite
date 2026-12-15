import { expect, test, type Page } from '@playwright/test';
import { ACCOUNTS, AUTH_FILES, BASE_URL, FIXTURES } from './helpers/fixtures';
import {
  createFoodRequest,
  expectApiError,
  findBusinessRequestByTitle,
  findRequestByTitle,
  futureDateInput,
  futureNeededBy,
  getBusinessGrowth,
  getCustomerGrowth,
  postCustomerAction,
  postBusinessAction,
  quoteFoodRequest,
  setLeadStage,
  uniqueTitle,
} from './helpers/growth';
import { currentUserId, withApi } from './helpers/session';

function requestCard(page: Page, title: string) {
  return page.locator('article').filter({
    has: page.getByRole('heading', { name: title, exact: true }),
  });
}

test.describe('anonymous request access', () => {
  test('E2E-GR-01 asks an anonymous visitor to sign in', async ({ page }) => {
    await page.goto('/requests');
    await expect(page.getByRole('heading', { name: 'Food requests' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Sign in' })).toBeVisible();
    await expect(page.getByText('Sign in to continue.')).toBeVisible();
  });
});

test.describe('request API guards', () => {
  test.use({ storageState: AUTH_FILES.customerA });

  test('E2E-GR-02 rejects a foreign origin and a mismatched account', async ({ page }) => {
    const accountId = await currentUserId(page.request);
    const body = {
      action: 'request',
      accountId,
      supplierId: FIXTURES.businessA.id,
      title: uniqueTitle('Origin guard'),
      requirement: 'Fictional origin guard request.',
      kind: 'custom',
      quantity: 1,
      budget: null,
      neededBy: new Date(Date.now() + 10 * 86_400_000).toISOString(),
    };

    const foreignOrigin = await page.request.post('/api/growth/customer', {
      headers: { origin: 'https://evil.example' },
      data: body,
    });
    expect(foreignOrigin.status()).toBe(403);
    expect(await foreignOrigin.json()).toEqual({ error: 'Invalid request origin.' });

    const mismatchedAccount = await page.request.post('/api/growth/customer', {
      headers: { origin: BASE_URL },
      data: { ...body, accountId: 'e2e-customer-b' },
    });
    expect(mismatchedAccount.status()).toBe(409);
    expect(await mismatchedAccount.json()).toEqual({ error: 'Account changed.' });
  });
});

test.describe('customer request journeys', () => {
  test.use({ storageState: AUTH_FILES.customerA });

  test('E2E-GR-03 creates one request through the browser form', async ({ page }) => {
    const title = uniqueTitle('UI single request');
    await page.goto(`/requests?supplier=${encodeURIComponent(FIXTURES.businessA.id)}`);
    await expect(page.getByRole('heading', { name: 'Request a quotation' })).toBeVisible();

    await page.locator('select[name="supplier"]').selectOption(FIXTURES.businessA.id);
    await page.getByLabel('Request type').selectOption('custom');
    await page.getByLabel('Title').fill(title);
    await page.getByLabel('Requirement').fill('Fictional browser-test requirement for a single business.');
    await page.getByLabel('Quantity').fill('12');
    await page.getByLabel('Budget in LKR (optional)').fill('12000');
    await page.getByLabel('Needed by').fill(futureDateInput(10));
    await page.getByRole('button', { name: 'Send request', exact: true }).click();

    await expect(page.getByText('Changes saved.', { exact: true })).toBeVisible();
    const card = requestCard(page, title);
    await expect(card).toBeVisible();
    await expect(card.locator('[data-status]')).toHaveText('open');
    await expect(card).toContainText('Budget Rs. 12,000');
  });

  test('E2E-GR-04 rejects a past requirement date', async ({ page }) => {
    const title = uniqueTitle('Past date request');
    await page.goto(`/requests?supplier=${encodeURIComponent(FIXTURES.businessA.id)}`);
    await expect(page.getByRole('heading', { name: 'Request a quotation' })).toBeVisible();

    await page.locator('select[name="supplier"]').selectOption(FIXTURES.businessA.id);
    await page.getByLabel('Title').fill(title);
    await page.getByLabel('Requirement').fill('Fictional request with a deliberately past date.');
    await page.getByLabel('Quantity').fill('2');
    await page.getByLabel('Needed by').fill('2000-01-01');
    await page.getByRole('button', { name: 'Send request', exact: true }).click();

    await expect(
      page.getByRole('alert').filter({ hasText: 'Choose a future requirement date within one year.' }),
    ).toBeVisible();
    await expect(requestCard(page, title)).toHaveCount(0);
  });

  test('E2E-GR-05 requires two to five businesses in multi-request mode', async ({ page }) => {
    await page.goto('/requests');
    const form = page.locator('section').filter({ has: page.getByRole('heading', { name: 'Request a quotation' }) });
    await expect(form.getByRole('heading', { name: 'Request a quotation' })).toBeVisible();
    await form.getByRole('checkbox', { name: 'Request quotations from multiple businesses', exact: true }).check();
    await form.getByRole('checkbox', { name: 'E2E growth bakery · Test town', exact: true }).check();
    await form.getByLabel('Title').fill(uniqueTitle('Invalid multi request'));
    await form.getByLabel('Requirement').fill('Fictional multi-business validation request.');
    await form.getByLabel('Quantity').fill('2');
    await form.getByLabel('Needed by').fill(futureDateInput(10));
    await form.getByRole('button', { name: 'Send separate requests', exact: true }).click();

    await expect(form.getByRole('alert')).toContainText(
      'Check the fields, date and number of selected businesses, then try again.',
    );
  });

  test('E2E-GR-06 sends one independent request to each selected business', async ({ page }) => {
    const title = uniqueTitle('UI multi request');
    await page.goto('/requests');
    await expect(page.getByRole('heading', { name: 'Request a quotation' })).toBeVisible();
    await page.getByRole('checkbox', { name: /Request quotations from multiple businesses/ }).check();
    await page.getByRole('checkbox', { name: 'E2E growth bakery · Test town', exact: true }).check();
    await page.getByRole('checkbox', { name: 'E2E growth caterer · Test town', exact: true }).check();
    await page.getByLabel('Title').fill(title);
    await page.getByLabel('Requirement').fill('Fictional multi-business requirement sent to two isolated fixtures.');
    await page.getByLabel('Quantity').fill('8');
    await page.getByLabel('Needed by').fill(futureDateInput(12));
    await page.getByRole('button', { name: 'Send separate requests', exact: true }).click();

    await expect(page.getByText('Changes saved.', { exact: true })).toBeVisible();
    await expect(page.locator('article').filter({ hasText: title })).toHaveCount(2);
    await expect(page.locator('article').filter({ hasText: title }).filter({ hasText: FIXTURES.businessA.name })).toHaveCount(1);
    await expect(page.locator('article').filter({ hasText: title }).filter({ hasText: FIXTURES.businessB.name })).toHaveCount(1);
  });

  test('E2E-GR-07 selects a quotation and shows the comparison panel', async ({ page }) => {
    const title = uniqueTitle('Select quotation');
    const request = await createFoodRequest(page.request, {
      title,
      supplierId: FIXTURES.businessA.id,
      quantity: 16,
      budget: 18000,
    });
    await withApi(AUTH_FILES.businessA, (api) =>
      quoteFoodRequest(api, request, 17_500, 'Fictional quotation terms for comparison and selection.'),
    );

    await page.goto('/requests');
    const card = requestCard(page, title);
    await expect(card).toBeVisible();
    await expect(card.locator('[data-status]')).toHaveText('quoted');
    await expect(card).toContainText('Rs. 17,500');

    await card.getByRole('checkbox', { name: 'Compare quotation' }).check();
    const comparison = page
      .locator('section')
      .filter({ has: page.getByRole('heading', { name: 'Quotation comparison' }) });
    await expect(comparison).toBeVisible();
    await expect(comparison).toContainText('Rs. 17,500');
    await expect(comparison).toContainText('Fictional quotation terms for comparison and selection.');

    await card.getByRole('button', { name: 'Select quotation' }).click();
    await expect(page.getByText('Changes saved.', { exact: true })).toBeVisible();
    await expect(card.locator('[data-status]')).toHaveText('selected');
    await expect(card.getByRole('button', { name: 'Select quotation' })).toHaveCount(0);
  });

  test('E2E-GR-08 rejects a stale quotation selection after a revised quote', async ({ page }) => {
    const title = uniqueTitle('Stale quotation');
    const request = await createFoodRequest(page.request, { title, supplierId: FIXTURES.businessA.id });
    await withApi(AUTH_FILES.businessA, (api) =>
      quoteFoodRequest(api, request, 9_000, 'First fictional quotation.'),
    );

    await page.goto('/requests');
    const card = requestCard(page, title);
    await expect(card.locator('[data-status]')).toHaveText('quoted');

    const revised = await findRequestByTitle(page.request, title);
    await withApi(AUTH_FILES.businessA, (api) =>
      quoteFoodRequest(api, revised, 10_500, 'Revised fictional quotation with changed terms.'),
    );

    await card.getByRole('button', { name: 'Select quotation' }).click();
    await expect(
      page.getByRole('alert').filter({
        hasText: 'Request expired, unavailable or quotation changed. Refresh to review the current terms.',
      }),
    ).toBeVisible();
    await expect(card.locator('[data-status]')).toHaveText('quoted');
  });

  test('E2E-GR-09 closes an active request', async ({ page }) => {
    const title = uniqueTitle('Close request');
    await createFoodRequest(page.request, { title, supplierId: FIXTURES.businessA.id });

    await page.goto('/requests');
    const card = requestCard(page, title);
    await expect(card.locator('[data-status]')).toHaveText('open');
    await card.getByRole('button', { name: 'Close request' }).click();

    await expect(page.getByText('Changes saved.', { exact: true })).toBeVisible();
    await expect(card.locator('[data-status]')).toHaveText('closed');
    await expect(card.getByRole('button', { name: 'Close request' })).toHaveCount(0);
  });

  test('E2E-GR-10 keeps another account request and quote out of reach', async ({ page }) => {
    const title = uniqueTitle('Cross account request');
    const request = await createFoodRequest(page.request, { title, supplierId: FIXTURES.businessA.id });
    await withApi(AUTH_FILES.businessA, (api) =>
      quoteFoodRequest(api, request, 6_500, 'Cross-account fictional quotation.'),
    );
    const quoted = await findRequestByTitle(page.request, title);

    await withApi(AUTH_FILES.customerB, async (api) => {
      const data = await getCustomerGrowth(api);
      expect(data.requests.some((row) => row.title === title)).toBeFalsy();
      const accountId = await currentUserId(api);
      const response = await postCustomerAction(api, {
        action: 'select',
        accountId,
        requestId: quoted.id,
        version: quoted.updatedAt,
        amount: quoted.quoteAmount,
        terms: quoted.quoteTerms,
      });
      expect(response.status()).toBe(409);

      const closeResponse = await postCustomerAction(api, {
        action: 'close',
        accountId,
        requestId: quoted.id,
      });
      expect(closeResponse.status()).toBe(409);
    });

    const unchanged = await findRequestByTitle(page.request, title);
    expect(unchanged.status).toBe('quoted');
  });

  test('E2E-GR-11 rejects an invalid quotation amount without changing the request', async ({ page }) => {
    const title = uniqueTitle('Invalid quote');
    const request = await createFoodRequest(page.request, { title, supplierId: FIXTURES.businessA.id });

    await withApi(AUTH_FILES.businessA, async (api) => {
      const accountId = await currentUserId(api);
      for (const amount of [0, -1, 100_000_001]) {
        const response = await postBusinessAction(api, {
          action: 'quote',
          accountId,
          requestId: request.id,
          version: request.updatedAt,
          amount,
          terms: `Invalid quotation amount ${amount}.`,
        });
        expect(response.status()).toBe(400);
        expect(await response.json()).toEqual({ error: 'Check required fields.' });
      }
    });

    const unchanged = await findRequestByTitle(page.request, title);
    expect(unchanged.status).toBe('open');
    expect(unchanged.quoteAmount).toBeNull();
  });
});

test.describe('quota rules', () => {
  test.use({ storageState: AUTH_FILES.customerC });

  test('E2E-GR-12 blocks a twenty-first active request', async ({ page }) => {
    const title = uniqueTitle('Quota request');
    await page.goto(`/requests?supplier=${encodeURIComponent(FIXTURES.businessA.id)}`);
    await expect(page.getByRole('heading', { name: 'Request a quotation' })).toBeVisible();
    await page.locator('select[name="supplier"]').selectOption(FIXTURES.businessA.id);
    await page.getByLabel('Title').fill(title);
    await page.getByLabel('Requirement').fill('Fictional request that must hit the active-request cap.');
    await page.getByLabel('Quantity').fill('1');
    await page.getByLabel('Needed by').fill(futureDateInput(10));
    await page.getByRole('button', { name: 'Send request', exact: true }).click();

    await expect(
      page.getByRole('alert').filter({ hasText: 'Close an existing active request first.' }),
    ).toBeVisible();
    await expect(requestCard(page, title)).toHaveCount(0);
  });
});

test.describe('expiry rules', () => {
  test.use({ storageState: AUTH_FILES.customerD });

  test('E2E-GR-13 does not count expired requests toward the cap', async ({ page }) => {
    const title = uniqueTitle('After expiry request');
    await page.goto(`/requests?supplier=${encodeURIComponent(FIXTURES.businessA.id)}`);
    await expect(page.getByRole('heading', { name: 'Request a quotation' })).toBeVisible();
    await page.locator('select[name="supplier"]').selectOption(FIXTURES.businessA.id);
    await page.getByLabel('Title').fill(title);
    await page.getByLabel('Requirement').fill('Fictional request sent after twenty earlier requests expired.');
    await page.getByLabel('Quantity').fill('1');
    await page.getByLabel('Needed by').fill(futureDateInput(10));
    await page.getByRole('button', { name: 'Send request', exact: true }).click();

    await expect(page.getByText('Changes saved.', { exact: true })).toBeVisible();
    await expect(requestCard(page, title).locator('[data-status]')).toHaveText('open');
  });
});

test.describe('business request workspace', () => {
  test.use({ storageState: AUTH_FILES.businessA });

  test('E2E-GR-14 sends a quotation from the business workspace', async ({ page }) => {
    const title = uniqueTitle('Business quote');
    const request = await withApi(AUTH_FILES.customerA, (api) =>
      createFoodRequest(api, { title, supplierId: FIXTURES.businessA.id, quantity: 20 }),
    );

    await page.goto('/profile/growth');
    await expect(page.getByRole('heading', { name: 'Growth & trade studio' })).toBeVisible();
    const card = requestCard(page, title);
    await expect(card).toBeVisible();
    await card.getByLabel('Total quotation in LKR').fill('21500');
    await card.getByLabel('Quotation terms').fill('Fictional business quotation submitted through the workspace.');
    await card.getByRole('button', { name: 'Send quotation' }).click();

    await expect(page.getByText('Changes saved.', { exact: true })).toBeVisible();
    const refreshed = await withApi(AUTH_FILES.customerA, (api) =>
      findRequestByTitle(api, title),
    );
    expect(refreshed.status).toBe('quoted');
    expect(refreshed.quoteAmount).toBe(21_500);
    expect(refreshed.quoteTerms).toBe('Fictional business quotation submitted through the workspace.');
    expect(refreshed.id).toBe(request.id);
  });

  test('E2E-GR-15 records a private lead stage from the business workspace', async ({ page }) => {
    const title = uniqueTitle('Business lead');
    await withApi(AUTH_FILES.customerA, (api) =>
      createFoodRequest(api, { title, supplierId: FIXTURES.businessA.id }),
    );

    await page.goto('/profile/growth');
    await expect(page.getByRole('heading', { name: 'Growth & trade studio' })).toBeVisible();
    const card = requestCard(page, title);
    await expect(card).toBeVisible();
    await card.locator('summary').filter({ hasText: 'Private lead management · new' }).click();
    await card.getByLabel('Lead stage').selectOption('contacted');
    await card.getByLabel('Private notes').fill('Fictional private follow-up note.');
    await card.getByRole('button', { name: 'Save lead' }).click();

    await expect(page.getByText('Changes saved.', { exact: true })).toBeVisible();
    await expect(card.locator('summary')).toContainText('Private lead management · contacted');
    await withApi(AUTH_FILES.businessA, async (api) => {
      const response = await api.get('/api/growth/business');
      const data = (await response.json()) as {
        requests: Array<{ title: string; businessLead?: { stage: string; notes: string } | null }>;
      };
      const row = data.requests.find((item) => item.title === title);
      expect(row?.businessLead?.stage).toBe('contacted');
      expect(row?.businessLead?.notes).toBe('Fictional private follow-up note.');
    });
  });

  test('E2E-GR-self rejects a business requesting a quotation from itself', async ({ page }) => {
    const title = uniqueTitle('Self request');
    await page.goto(`/requests?supplier=${encodeURIComponent(FIXTURES.businessA.id)}`);
    await expect(page.getByRole('heading', { name: 'Request a quotation' })).toBeVisible();
    await page.locator('select[name="supplier"]').selectOption(FIXTURES.businessA.id);
    await page.getByLabel('Title').fill(title);
    await page.getByLabel('Requirement').fill('Fictional self-request that must be rejected by the server.');
    await page.getByLabel('Quantity').fill('2');
    await page.getByLabel('Needed by').fill(futureDateInput(10));
    await page.getByRole('button', { name: 'Send request', exact: true }).click();

    await expect(
      page.getByRole('alert').filter({
        hasText: 'You cannot request a quotation from your own business.',
      }),
    ).toBeVisible();
    await expect(requestCard(page, title)).toHaveCount(0);
  });

  test('E2E-GR-quote persists a revision and rejects a stale business quote', async () => {
    const title = uniqueTitle('Business quote revision');
    await withApi(AUTH_FILES.customerB, (api) =>
      createFoodRequest(api, { title, supplierId: FIXTURES.businessA.id }),
    );

    await withApi(AUTH_FILES.businessA, async (api) => {
      const first = await findBusinessRequestByTitle(api, title);
      await quoteFoodRequest(api, first, 8_000, 'First fictional business quotation.');
      const revised = await findBusinessRequestByTitle(api, title);
      await quoteFoodRequest(api, revised, 9_250, 'Revised fictional business quotation.');
      const accountId = await currentUserId(api);
      const stale = await postBusinessAction(api, {
        action: 'quote',
        accountId,
        requestId: first.id,
        version: first.updatedAt,
        amount: 9_999,
        terms: 'Stale fictional quotation that must not overwrite the revision.',
      });
      await expectApiError(
        stale,
        409,
        'Request expired or changed. Refresh before sending a quotation.',
      );
    });

    const customer = await withApi(AUTH_FILES.customerB, (api) =>
      findRequestByTitle(api, title),
    );
    expect(customer.status).toBe('quoted');
    expect(customer.quoteAmount).toBe(9_250);
    expect(customer.quoteTerms).toBe('Revised fictional business quotation.');
  });

  test('E2E-GR-lead persists every stage and rejects a stale lead version', async () => {
    const title = uniqueTitle('Lead stage lifecycle');
    await withApi(AUTH_FILES.customerB, (api) =>
      createFoodRequest(api, { title, supplierId: FIXTURES.businessA.id }),
    );

    await withApi(AUTH_FILES.businessA, async (api) => {
      for (const stage of ['contacted', 'won', 'lost', 'new'] as const) {
        const current = await findBusinessRequestByTitle(api, title);
        await setLeadStage(api, current, stage, `Fictional ${stage} note.`);
        const after = await findBusinessRequestByTitle(api, title);
        expect(after.businessLead?.stage).toBe(stage);
        expect(after.businessLead?.notes).toBe(`Fictional ${stage} note.`);
      }

      const current = await findBusinessRequestByTitle(api, title);
      const staleVersion = current.businessLead!.updatedAt;
      await setLeadStage(api, current, 'won', 'Latest fictional lead note.');
      const accountId = await currentUserId(api);
      const stale = await postBusinessAction(api, {
        action: 'lead',
        accountId,
        requestId: current.id,
        version: staleVersion,
        stage: 'lost',
        notes: 'Stale note must not overwrite the latest lead.',
        followUpAt: null,
      });
      await expectApiError(stale, 409, 'Lead changed or unavailable. Refresh before saving.');

      const final = await findBusinessRequestByTitle(api, title);
      expect(final.businessLead?.stage).toBe('won');
      expect(final.businessLead?.notes).toBe('Latest fictional lead note.');
    });

    const customer = await withApi(AUTH_FILES.customerB, (api) =>
      findRequestByTitle(api, title),
    );
    expect('businessLead' in customer).toBe(false);
    expect(JSON.stringify(customer)).not.toContain('Latest fictional lead note.');
  });

  test('E2E-GR-business keeps customer fields and other requests private', async ({ page }) => {
    const title = uniqueTitle('Business privacy boundary');
    await withApi(AUTH_FILES.customerB, (api) =>
      createFoodRequest(api, { title, supplierId: FIXTURES.businessA.id }),
    );

    const ownRow = await withApi(AUTH_FILES.businessA, (api) =>
      findBusinessRequestByTitle(api, title),
    );
    expect('user' in ownRow).toBe(false);
    expect('customerEmail' in ownRow).toBe(false);
    expect(JSON.stringify(ownRow)).not.toContain(ACCOUNTS.customerB);

    const otherBusiness = await withApi(AUTH_FILES.businessB, (api) =>
      getBusinessGrowth(api),
    );
    expect(otherBusiness.requests.some((row) => row.title === title)).toBeFalsy();

    await page.goto('/profile/growth');
    const card = requestCard(page, title);
    await expect(card).toBeVisible();
    await expect(card).not.toContainText(ACCOUNTS.customerB);
  });
});

test.describe('request validation boundaries', () => {
  test.use({ storageState: AUTH_FILES.customerF });

  test('E2E-GR-validation rejects missing and out-of-range fields', async ({ page }) => {
    const accountId = await currentUserId(page.request);
    const prefix = uniqueTitle('Invalid fields');
    const base = {
      action: 'request',
      accountId,
      supplierId: FIXTURES.businessA.id,
      title: `${prefix} base`,
      requirement: 'Fictional validation request that should never be created.',
      kind: 'custom',
      quantity: 1,
      budget: null,
      neededBy: futureNeededBy(10).toISOString(),
    };
    const cases: Array<[string, Record<string, unknown>]> = [
      ['blank title', { title: '' }],
      ['blank requirement', { requirement: '' }],
      ['blank supplier', { supplierId: '' }],
      ['blank date', { neededBy: '' }],
      ['quantity zero', { quantity: 0 }],
      ['quantity above maximum', { quantity: 100_001 }],
      ['fractional quantity', { quantity: 1.5 }],
      ['budget zero', { budget: 0 }],
      ['budget above maximum', { budget: 100_000_001 }],
    ];

    for (const [label, override] of cases) {
      const response = await postCustomerAction(page.request, { ...base, ...override });
      await expectApiError(
        response,
        400,
        'Check the required fields and values.',
        label,
      );
    }

    const data = await getCustomerGrowth(page.request);
    expect(data.requests.some((row) => row.title.startsWith(prefix))).toBeFalsy();
  });

  test('E2E-GR-date rejects past and beyond-one-year requirement dates', async ({ page }) => {
    const accountId = await currentUserId(page.request);
    const prefix = uniqueTitle('Invalid date');
    const base = {
      action: 'request',
      accountId,
      supplierId: FIXTURES.businessA.id,
      requirement: 'Fictional date validation request that should never be created.',
      kind: 'custom',
      quantity: 1,
      budget: null,
    };

    for (const [label, neededBy] of [
      ['past date', new Date(Date.now() - 86_400_000).toISOString()],
      ['beyond one year', new Date(Date.now() + 366 * 86_400_000).toISOString()],
    ] as const) {
      const response = await postCustomerAction(page.request, {
        ...base,
        title: `${prefix} ${label}`,
        neededBy,
      });
      await expectApiError(
        response,
        400,
        'Choose a future requirement date within one year.',
      );
    }

    const data = await getCustomerGrowth(page.request);
    expect(data.requests.some((row) => row.title.startsWith(prefix))).toBeFalsy();
  });

  test('E2E-GR-multi rejects one, six and duplicate supplier selections', async ({ page }) => {
    const accountId = await currentUserId(page.request);
    const prefix = uniqueTitle('Invalid multi');
    const base = {
      action: 'requestMultiple',
      accountId,
      requirement: 'Fictional multi-business validation request that should never be created.',
      kind: 'custom',
      quantity: 1,
      budget: null,
      neededBy: futureNeededBy(10).toISOString(),
    };
    const cases: Array<[string, string[]]> = [
      ['one supplier', [FIXTURES.businessA.id]],
      [
        'six suppliers',
        [
          FIXTURES.businessA.id,
          FIXTURES.businessB.id,
          FIXTURES.limitBusiness.id,
          FIXTURES.planBusiness.id,
          FIXTURES.moderationBusiness.id,
          FIXTURES.spareBusiness.id,
        ],
      ],
      ['duplicate suppliers', [FIXTURES.businessA.id, FIXTURES.businessA.id]],
    ];

    for (const [label, supplierIds] of cases) {
      const response = await postCustomerAction(page.request, {
        ...base,
        title: `${prefix} ${label}`,
        supplierIds,
      });
      await expectApiError(response, 400, 'Check the required fields and values.');
    }

    const data = await getCustomerGrowth(page.request);
    expect(data.requests.some((row) => row.title.startsWith(prefix))).toBeFalsy();
  });
});

test.describe('wholesale request validation', () => {
  test.use({ storageState: AUTH_FILES.customerF });

  test('E2E-GR-wholesale rejects below MOQ, short lead time and unpublished offering', async ({ page }) => {
    const accountId = await currentUserId(page.request);
    const prefix = uniqueTitle('Invalid wholesale');
    const base = {
      action: 'request',
      accountId,
      supplierId: FIXTURES.businessA.id,
      itemId: FIXTURES.businessA.itemId,
      requirement: 'Fictional wholesale validation request that should never be created.',
      kind: 'wholesale',
      quantity: 9,
      budget: null,
      neededBy: futureNeededBy(10).toISOString(),
    };

    await expectApiError(
      await postCustomerAction(page.request, {
        ...base,
        title: `${prefix} below moq`,
      }),
      409,
      'Offering unavailable or quantity below its current minimum.',
    );

    await expectApiError(
      await postCustomerAction(page.request, {
        ...base,
        title: `${prefix} short lead time`,
        quantity: FIXTURES.businessA.wholesale.moq,
        neededBy: new Date(Date.now() + 2 * 86_400_000).toISOString(),
      }),
      409,
      'Choose a date that allows the offering’s lead time.',
    );

    await expectApiError(
      await postCustomerAction(page.request, {
        ...base,
        supplierId: FIXTURES.limitBusiness.id,
        itemId: FIXTURES.limitBusiness.item4Id,
        title: `${prefix} unpublished offering`,
        quantity: 1,
      }),
      409,
      'Offering unavailable or quantity below its current minimum.',
    );

    await expectApiError(
      await postCustomerAction(page.request, {
        ...base,
        itemId: FIXTURES.businessA.blockedItemId,
        title: `${prefix} blocked offering`,
        quantity: 1,
      }),
      409,
      'Offering unavailable or quantity below its current minimum.',
    );

    const data = await getCustomerGrowth(page.request);
    expect(data.requests.some((row) => row.title.startsWith(prefix))).toBeFalsy();
  });

  test('E2E-GR-wholesale stores a valid offering terms snapshot', async ({ page }) => {
    const title = uniqueTitle('Valid wholesale');
    const request = await createFoodRequest(page.request, {
      title,
      supplierId: FIXTURES.businessA.id,
      itemId: FIXTURES.businessA.itemId,
      kind: 'wholesale',
      quantity: FIXTURES.businessA.wholesale.moq,
      neededBy: futureNeededBy(10),
    });

    expect(request.status).toBe('open');
    expect(request.requirement).toContain(
      `Wholesale offering: ${FIXTURES.businessA.itemName}`,
    );
    expect(request.requirement).toContain(
      `Minimum: ${FIXTURES.businessA.wholesale.moq} ${FIXTURES.businessA.wholesale.unit}`,
    );
    expect(request.requirement).toContain(
      `Indicative unit price: LKR ${FIXTURES.businessA.wholesale.unitPrice}`,
    );
    expect(request.requirement).toContain(
      `Lead time: ${FIXTURES.businessA.wholesale.leadDays} day(s)`,
    );
  });
});

test.describe('expired quotation selection', () => {
  test.use({ storageState: AUTH_FILES.customerB });

  test('E2E-GR-expired displays an expired quotation and rejects direct selection', async ({ page }) => {
    await page.goto('/requests');
    const card = requestCard(page, FIXTURES.expiredQuote.title);
    await expect(card).toBeVisible();
    await expect(card.locator('[data-status]')).toHaveText('expired');
    await expect(card.getByRole('button', { name: 'Select quotation' })).toHaveCount(0);

    const request = await findRequestByTitle(page.request, FIXTURES.expiredQuote.title);
    const accountId = await currentUserId(page.request);
    const response = await postCustomerAction(page.request, {
      action: 'select',
      accountId,
      requestId: request.id,
      version: request.updatedAt,
      amount: request.quoteAmount,
      terms: request.quoteTerms,
    });
    await expectApiError(
      response,
      409,
      'Request expired, unavailable or quotation changed. Refresh to review the current terms.',
    );
  });
});

test.describe('quotation comparison limit', () => {
  test.use({ storageState: AUTH_FILES.customerD });

  test('E2E-GR-compare shows five quotations and disables the sixth checkbox', async ({ page }) => {
    const titles: string[] = [];
    for (let index = 0; index < 6; index += 1) {
      const title = uniqueTitle(`Compare quotation ${index + 1}`);
      titles.push(title);
      const request = await createFoodRequest(page.request, {
        title,
        supplierId: FIXTURES.businessA.id,
      });
      await withApi(AUTH_FILES.businessA, (api) =>
        quoteFoodRequest(
          api,
          request,
          1_000 + index * 100,
          `Fictional comparison terms ${index + 1}.`,
        ),
      );
    }

    await page.goto('/requests');
    const boxes = titles.map((title) =>
      requestCard(page, title).getByRole('checkbox', { name: 'Compare quotation' }),
    );
    for (let index = 0; index < 5; index += 1) {
      await boxes[index].check();
      await expect(boxes[index]).toBeChecked();
    }
    await expect(boxes[5]).toBeDisabled();

    const comparison = page.locator('div.fp-growth-panel').filter({
      has: page.getByRole('heading', { name: 'Quotation comparison', exact: true }),
    });
    await expect(comparison).toBeVisible();
    for (const title of titles.slice(0, 5)) {
      await expect(comparison).toContainText(title);
    }
    await expect(comparison).not.toContainText(titles[5]);
  });
});

test.describe('growth mutation rate limit', () => {
  test.use({ storageState: AUTH_FILES.customerE });

  test('E2E-GR-rate returns 429 after twenty mutations in one window', async ({ page }) => {
    for (let index = 0; index < 20; index += 1) {
      const response = await postCustomerAction(page.request, {});
      expect(response.status(), `Mutation ${index + 1} should be parsed and rejected`).toBe(400);
    }

    const limited = await postCustomerAction(page.request, {});
    await expectApiError(limited, 429, 'Too many changes.');
  });
});
