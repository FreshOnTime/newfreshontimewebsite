import {
  expect,
  request as playwrightRequest,
  type APIRequestContext,
} from '@playwright/test';
import { BASE_URL, E2E_PASSWORD } from './fixtures';

/** Sign in through the same endpoint the browser client uses. */
export async function signInViaApi(api: APIRequestContext, email: string) {
  const response = await api.post('/api/auth/signin', {
    data: { identifier: email, password: E2E_PASSWORD, rememberMe: true },
  });
  const body = response.ok() ? '' : await response.text();
  expect(
    response.ok(),
    `Fixture sign-in failed for ${email} (${response.status()}): ${body}`,
  ).toBeTruthy();
  return response;
}

/** Resolve the authenticated account id. Growth POST bodies require it. */
export async function currentUserId(api: APIRequestContext): Promise<string> {
  const response = await api.get('/api/auth/me');
  const body = response.ok() ? '' : await response.text();
  expect(
    response.ok(),
    `Unable to read the fixture account (${response.status()}): ${body}`,
  ).toBeTruthy();
  const data = (await response.json()) as { user?: { userId?: string } };
  expect(data.user?.userId, 'Fixture account response did not include a user id').toBeTruthy();
  return data.user!.userId!;
}

/** Create a cookie-bearing API context from a Playwright storage-state file. */
export async function apiAs(storageState: string): Promise<APIRequestContext> {
  return playwrightRequest.newContext({
    baseURL: BASE_URL,
    storageState,
    extraHTTPHeaders: { origin: BASE_URL },
  });
}

/** Run a callback with a disposable authenticated API context. */
export async function withApi<T>(
  storageState: string,
  run: (api: APIRequestContext) => Promise<T>,
): Promise<T> {
  const api = await apiAs(storageState);
  try {
    return await run(api);
  } finally {
    await api.dispose();
  }
}
