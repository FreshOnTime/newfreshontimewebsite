import { resolve } from 'node:path';

/**
 * Stable identifiers and credentials for isolated Playwright fixtures.
 *
 * These records are created by scripts/e2e-seed.mjs. Keep values in sync with
 * that file; the browser tests intentionally never depend on production data.
 */
export const BASE_URL = (
  process.env.BASE_URL || `http://127.0.0.1:${process.env.TEST_APP_PORT || 3100}`
).replace(/\/$/, '');

export const E2E_PASSWORD = process.env.E2E_FIXTURE_PASSWORD || 'E2eFixtureOnly123!';

const authFile = (name: string) => resolve(process.cwd(), 'e2e', '.auth', name);

export const ACCOUNTS = {
  customerA: 'e2e-customer@example.invalid',
  customerB: 'e2e-customer-b@example.invalid',
  customerC: 'e2e-customer-c@example.invalid',
  customerD: 'e2e-customer-d@example.invalid',
  customerE: 'e2e-customer-e@example.invalid',
  customerF: 'e2e-customer-f@example.invalid',
  admin: 'e2e-admin@example.invalid',
  businessA: 'e2e-growth-maker@example.invalid',
  businessB: 'e2e-growth-caterer-user@example.invalid',
  limitBusiness: 'e2e-growth-limit-user@example.invalid',
  planBusiness: 'e2e-growth-plan-user@example.invalid',
  moderationBusiness: 'e2e-moderation-user@example.invalid',
  expiredBusiness: 'e2e-growth-expired-user@example.invalid',
} as const;

export const AUTH_FILES = {
  customerA: authFile('customer-a.json'),
  customerB: authFile('customer-b.json'),
  customerC: authFile('customer-c.json'),
  customerD: authFile('customer-d.json'),
  customerE: authFile('customer-e.json'),
  customerF: authFile('customer-f.json'),
  admin: authFile('admin.json'),
  businessA: authFile('business-a.json'),
  businessB: authFile('business-b.json'),
  limitBusiness: authFile('limit-business.json'),
  moderationBusiness: authFile('moderation-business.json'),
  expiredBusiness: authFile('expired-business.json'),
} as const;

export const FIXTURES = {
  businessA: {
    id: 'e2e-growth-bakery',
    name: 'E2E growth bakery',
    town: 'Test town',
    itemId: 'e2e-growth-loaf',
    itemName: 'E2E growth loaf',
    unpricedItemId: 'e2e-growth-unpriced',
    unpricedItemName: 'E2E unpriced loaf',
    blockedItemId: 'e2e-growth-blocked',
    blockedItemName: 'E2E blocked loaf',
    wholesale: { moq: 10, unit: 'loaves', unitPrice: 450, leadDays: 3 },
  },
  businessB: {
    id: 'e2e-growth-caterer',
    name: 'E2E growth caterer',
    town: 'Test town',
    itemId: 'e2e-growth-platter',
    itemName: 'E2E growth platter',
    secondItemId: 'e2e-growth-caterer-tray',
    secondItemName: 'E2E caterer tray',
  },
  limitBusiness: {
    id: 'e2e-growth-limit',
    name: 'E2E growth limit business',
    item4Id: 'e2e-limit-item-4',
    item4Name: 'E2E limit item 4',
  },
  planBusiness: {
    id: 'e2e-growth-plan',
    name: 'E2E plan business',
  },
  spareBusiness: {
    id: 'e2e-growth-spare',
    name: 'E2E growth spare',
    pagedPrefix: 'E2E paged offering',
  },
  expiredBusiness: {
    id: 'e2e-growth-expired',
    name: 'E2E expired plan business',
    item4Id: 'e2e-expired-item-4',
    item4Name: 'E2E expired plan item 4',
  },
  moderationBusiness: {
    id: 'e2e-moderation-business',
    name: 'E2E moderation business',
    itemId: 'e2e-moderation-loaf',
    itemName: 'E2E moderation loaf',
  },
  prospects: {
    pending: { id: 'e2e-prospect-claim-pending', name: 'E2E pending claim prospect' },
    rejected: { id: 'e2e-prospect-claim-rejected', name: 'E2E rejected claim prospect' },
    verified: { id: 'e2e-prospect-claim-verified', name: 'E2E verified claim prospect' },
    open: { id: 'e2e-prospect-claim-open', name: 'E2E open claim prospect' },
    adminReview: { id: 'e2e-prospect-claim-admin', name: 'E2E admin review prospect' },
    adminReject: { id: 'e2e-prospect-claim-reject', name: 'E2E admin reject prospect' },
    duplicate: { id: 'e2e-prospect-claim-duplicate', name: 'E2E duplicate claim prospect' },
    adminStale: { id: 'e2e-prospect-claim-stale', name: 'E2E admin unconfirmed prospect' },
    private: { id: 'e2e-prospect-private', name: 'E2E private prospect' },
  },
  expiredQuote: {
    title: 'E2E expired quoted fixture',
  },
} as const;
