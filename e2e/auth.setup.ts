import { expect, test as setup } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { ACCOUNTS, AUTH_FILES, E2E_PASSWORD } from './helpers/fixtures';

setup.describe.configure({ mode: 'serial' });

mkdirSync('e2e/.auth', { recursive: true });

const roles = [
  ['customer A', AUTH_FILES.customerA, ACCOUNTS.customerA],
  ['customer B', AUTH_FILES.customerB, ACCOUNTS.customerB],
  ['customer C', AUTH_FILES.customerC, ACCOUNTS.customerC],
  ['customer D', AUTH_FILES.customerD, ACCOUNTS.customerD],
  ['customer E', AUTH_FILES.customerE, ACCOUNTS.customerE],
  ['customer F', AUTH_FILES.customerF, ACCOUNTS.customerF],
  ['admin', AUTH_FILES.admin, ACCOUNTS.admin],
  ['business A', AUTH_FILES.businessA, ACCOUNTS.businessA],
  ['business B', AUTH_FILES.businessB, ACCOUNTS.businessB],
  ['limit business', AUTH_FILES.limitBusiness, ACCOUNTS.limitBusiness],
  ['moderation business', AUTH_FILES.moderationBusiness, ACCOUNTS.moderationBusiness],
  ['expired-plan business', AUTH_FILES.expiredBusiness, ACCOUNTS.expiredBusiness],
] as const;

for (const [label, storageState, email] of roles) {
  setup(`authenticate ${label}`, async ({ page }) => {
    const response = await page.request.post('/api/auth/signin', {
      data: { identifier: email, password: E2E_PASSWORD, rememberMe: true },
    });
    const body = response.ok() ? '' : await response.text();
    expect(
      response.ok(),
      `Could not authenticate ${label} (${response.status()}): ${body}`,
    ).toBeTruthy();
    await page.goto('/');
    await page.context().storageState({ path: storageState });
  });
}
