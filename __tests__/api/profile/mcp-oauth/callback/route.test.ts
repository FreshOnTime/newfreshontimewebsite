jest.mock('next/server', () => jest.requireActual('next/server'));

import { NextRequest } from 'next/server';
import { verifyToken } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { oauthProvider, providerDiscovery, verifyProviderToken } from '@/lib/mcp/oauth';
import { GET } from '@/app/api/profile/mcp-oauth/callback/route';

jest.mock('@/lib/prisma', () => ({
  __esModule: true,
  default: { oAuthIdentity: { findUnique: jest.fn(), upsert: jest.fn() } },
}));

jest.mock('@/lib/auth', () => ({ verifyToken: jest.fn() }));

jest.mock('@/lib/mcp/oauth', () => ({
  oauthProvider: jest.fn(),
  providerDiscovery: jest.fn(),
  providerIdentity: jest.fn((issuer: string) => `id:${issuer}`),
  verifyProviderToken: jest.fn(),
}));

const provider = {
  issuer: 'https://example.invalid',
  resource: 'https://example.invalid/api/mcp',
  clientId: 'link-client',
  clientSecret: 'not-a-real-secret',
};

function request(query: string, cookies: Record<string, string> = {}) {
  const cookie = Object.entries(cookies).map(([name, value]) => `${name}=${value}`).join('; ');
  return new NextRequest(`http://localhost/api/profile/mcp-oauth/callback?${query}`, {
    headers: cookie ? { cookie } : {},
  });
}

const saved = {
  fp_mcp_link_state: 'state-1',
  fp_mcp_link_nonce: 'nonce-1',
  fp_mcp_link_verifier: 'verifier-1',
};

beforeEach(() => {
  jest.clearAllMocks();
});

describe('profile mcp oauth callback', () => {
  it('rejects a callback whose state does not match the link cookie', async () => {
    const response = await GET(request('state=other&code=abc', saved));
    expect(response.headers.get('location')).toContain('/profile/agent-access?oauth=failed');
  });

  it('rejects a provider error before exchanging the code', async () => {
    const response = await GET(request('state=state-1&error=access_denied', saved));
    expect(response.headers.get('location')).toContain('oauth=failed');
    expect(oauthProvider).not.toHaveBeenCalled();
  });

  it('rejects a signed-in account that is not a customer', async () => {
    (verifyToken as jest.Mock).mockResolvedValue({ userId: 'staff-1', role: 'admin' });
    const response = await GET(request('state=state-1&code=abc', saved));
    expect(response.headers.get('location')).toContain('oauth=failed');
  });

  it('refuses to attach a provider account that belongs to someone else', async () => {
    (verifyToken as jest.Mock).mockResolvedValue({ userId: 'cust-1', role: 'customer' });
    (oauthProvider as jest.Mock).mockReturnValue(provider);
    (providerDiscovery as jest.Mock).mockResolvedValue({ token_endpoint: 'https://example.invalid/token' });
    (verifyProviderToken as jest.Mock).mockResolvedValue({ sub: 'provider-user', nonce: 'nonce-1' });
    (prisma.oAuthIdentity.findUnique as jest.Mock).mockResolvedValue({ userId: 'cust-2' });
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ id_token: 'header.payload.sig' }),
    }) as unknown as typeof fetch;

    const response = await GET(request('state=state-1&code=abc', saved));
    expect(response.headers.get('location')).toContain('oauth=conflict');
    expect(prisma.oAuthIdentity.upsert).not.toHaveBeenCalled();
  });

  it('links the provider account after a successful token exchange', async () => {
    (verifyToken as jest.Mock).mockResolvedValue({ userId: 'cust-1', role: 'customer' });
    (oauthProvider as jest.Mock).mockReturnValue(provider);
    (providerDiscovery as jest.Mock).mockResolvedValue({ token_endpoint: 'https://example.invalid/token' });
    (verifyProviderToken as jest.Mock).mockResolvedValue({ sub: 'provider-user', nonce: 'nonce-1' });
    (prisma.oAuthIdentity.findUnique as jest.Mock).mockResolvedValue(null);
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ id_token: 'header.payload.sig' }),
    }) as unknown as typeof fetch;

    const response = await GET(request('state=state-1&code=abc', saved));
    expect(response.headers.get('location')).toContain('oauth=linked');
    expect(prisma.oAuthIdentity.upsert).toHaveBeenCalled();
  });
});
