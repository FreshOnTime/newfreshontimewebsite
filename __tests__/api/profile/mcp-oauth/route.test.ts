jest.mock('next/server', () => jest.requireActual('next/server'));

import { NextRequest } from 'next/server';
import { verifyToken } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { oauthProvider, providerIdentity } from '@/lib/mcp/oauth';
import { DELETE, GET } from '@/app/api/profile/mcp-oauth/route';

jest.mock('@/lib/prisma', () => ({
  __esModule: true,
  default: { oAuthIdentity: { count: jest.fn(), deleteMany: jest.fn() } },
}));

jest.mock('@/lib/auth', () => ({ verifyToken: jest.fn() }));

jest.mock('@/lib/mcp/oauth', () => ({
  oauthProvider: jest.fn(),
  providerIdentity: jest.fn((issuer: string) => `id:${issuer}`),
}));

const provider = {
  issuer: 'https://example.invalid',
  resource: 'https://example.invalid/api/mcp',
  clientId: 'link-client',
  clientSecret: 'not-a-real-secret',
};

function request(cookie = false) {
  return new NextRequest('http://localhost/api/profile/mcp-oauth', {
    headers: cookie ? { cookie: 'accessToken=token', origin: 'http://localhost' } : {},
  });
}

beforeEach(() => {
  jest.clearAllMocks();
});

describe('profile mcp oauth status', () => {
  it('requires a signed-in account', async () => {
    (verifyToken as jest.Mock).mockResolvedValue(null);
    const response = await GET(request());
    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ error: 'Sign in required' });
  });

  it('reports an unconfigured provider without looking up a link', async () => {
    (verifyToken as jest.Mock).mockResolvedValue({ userId: 'cust-1', role: 'customer' });
    (oauthProvider as jest.Mock).mockReturnValue(null);
    const response = await GET(request());
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ configured: false, linked: false });
    expect(prisma.oAuthIdentity.count).not.toHaveBeenCalled();
  });

  it('reports whether the signed-in customer is linked', async () => {
    (verifyToken as jest.Mock).mockResolvedValue({ userId: 'cust-1', role: 'customer' });
    (oauthProvider as jest.Mock).mockReturnValue(provider);
    (prisma.oAuthIdentity.count as jest.Mock).mockResolvedValue(1);
    const response = await GET(request());
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ configured: true, linked: true });
    expect(providerIdentity).toHaveBeenCalledWith(provider.issuer);
    expect(prisma.oAuthIdentity.count).toHaveBeenCalledWith({
      where: { userId: 'cust-1', provider: 'id:https://example.invalid' },
    });
  });
});

describe('profile mcp oauth disconnect', () => {
  it('rejects a request that did not come from the site', async () => {
    const response = await DELETE(request());
    expect(response.status).toBe(403);
  });

  it('requires a signed-in account', async () => {
    (verifyToken as jest.Mock).mockResolvedValue(null);
    const response = await DELETE(request(true));
    expect(response.status).toBe(401);
  });

  it('refuses to disconnect when OAuth is not configured', async () => {
    (verifyToken as jest.Mock).mockResolvedValue({ userId: 'cust-1', role: 'customer' });
    (oauthProvider as jest.Mock).mockReturnValue(null);
    const response = await DELETE(request(true));
    expect(response.status).toBe(503);
  });

  it('deletes only the signed-in customer link', async () => {
    (verifyToken as jest.Mock).mockResolvedValue({ userId: 'cust-1', role: 'customer' });
    (oauthProvider as jest.Mock).mockReturnValue(provider);
    (prisma.oAuthIdentity.deleteMany as jest.Mock).mockResolvedValue({ count: 1 });
    const response = await DELETE(request(true));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ disconnected: true, count: 1 });
  });
});
