jest.mock('next/server', () => jest.requireActual('next/server'));

import { NextRequest } from 'next/server';
import { verifyToken } from '@/lib/auth';
import { oauthProvider, providerDiscovery } from '@/lib/mcp/oauth';
import { GET } from '@/app/api/profile/mcp-oauth/link/route';

jest.mock('@/lib/auth', () => ({ verifyToken: jest.fn() }));

jest.mock('@/lib/mcp/oauth', () => ({
  oauthProvider: jest.fn(),
  providerDiscovery: jest.fn(),
}));

const provider = {
  issuer: 'https://example.invalid',
  resource: 'https://example.invalid/api/mcp',
  clientId: 'link-client',
  clientSecret: 'not-a-real-secret',
};

function request() {
  return new NextRequest('http://localhost/api/profile/mcp-oauth/link');
}

beforeEach(() => {
  jest.clearAllMocks();
});

describe('profile mcp oauth link', () => {
  it('sends anonymous and non-customer visitors to sign in', async () => {
    (verifyToken as jest.Mock).mockResolvedValue(null);
    const anonymous = await GET(request());
    expect(anonymous.status).toBe(307);
    expect(anonymous.headers.get('location')).toContain('/auth/login?redirect=/profile/agent-access');

    (verifyToken as jest.Mock).mockResolvedValue({ userId: 'staff-1', role: 'admin' });
    const staff = await GET(request());
    expect(staff.headers.get('location')).toContain('/auth/login');
  });

  it('reports when account linking is not configured', async () => {
    (verifyToken as jest.Mock).mockResolvedValue({ userId: 'cust-1', role: 'customer' });
    (oauthProvider as jest.Mock).mockReturnValue(null);
    const response = await GET(request());
    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({ error: 'ChatGPT account linking is not configured.' });
  });

  it('starts the authorize redirect and stores the link cookies', async () => {
    (verifyToken as jest.Mock).mockResolvedValue({ userId: 'cust-1', role: 'customer' });
    (oauthProvider as jest.Mock).mockReturnValue(provider);
    (providerDiscovery as jest.Mock).mockResolvedValue({
      authorization_endpoint: 'https://example.invalid/authorize',
      token_endpoint: 'https://example.invalid/token',
      jwks_uri: 'https://example.invalid/jwks',
    });
    const response = await GET(request());
    const location = new URL(response.headers.get('location') || '');
    expect(location.origin + location.pathname).toBe('https://example.invalid/authorize');
    expect(location.searchParams.get('client_id')).toBe('link-client');
    expect(location.searchParams.get('code_challenge_method')).toBe('S256');
    expect(response.cookies.get('fp_mcp_link_state')?.value).toBeTruthy();
    expect(response.cookies.get('fp_mcp_link_verifier')?.value).toBeTruthy();
  });

  it('returns 503 when discovery fails', async () => {
    (verifyToken as jest.Mock).mockResolvedValue({ userId: 'cust-1', role: 'customer' });
    (oauthProvider as jest.Mock).mockReturnValue(provider);
    (providerDiscovery as jest.Mock).mockRejectedValue(new Error('discovery down'));
    const response = await GET(request());
    expect(response.status).toBe(503);
  });
});
