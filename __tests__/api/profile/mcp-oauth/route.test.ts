import { NextRequest } from 'next/server';
import { verifyToken } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { oauthProvider } from '@/lib/mcp/oauth';

jest.mock('@/lib/prisma', () => ({
  __esModule: true,
  default: {
    findUnique: jest.fn(),
    count: jest.fn().mockReturnValue(1),
    deleteMany: jest.fn(),
    upsert: jest.fn(),
  },
}));

jest.mock('@/lib/auth', () => ({ verifyToken: jest.fn }));

const db = {
  findUnique: jest.fn(),
  count: jest.fn().mockReturnValue(1),
  deleteMany: jest.fn(),
  upsert: jest.fn(),
};

const route = require('../../app/api/profile/mcp-oauth/route').default;

function makeUser(userId: string, role: string): any {
  return { userId, email: `user${userId}@example.invalid`, role, secondaryRoles: [] };
}

beforeEach(() => {
  jest.clearAllMocks();
});

describe('profile/mcp-oauth/route/GET', () => {
  it('returns 401 with error JSON when no valid token is found', async () => {
    const req = new NextRequest({ url: '/profile/mcp-oauth/route' });
    (verifyToken as jest.Mock).mockResolvedValue(null);
    const res = await route.GET(req);
    expect(res.status()).toBe(401);
    expect(res.headers.get('content-type')).toBe('application/json');
    expect(JSON.parse(res.text()!)).toEqual({ error: 'Authentication required' });
  });

  it('returns 401 when the user role is not customer', async () => {
    const req = new NextRequest({ url: '/profile/mcp-oauth/route' });
    (verifyToken as jest.Mock).mockResolvedValue(makeUser('other-user', 'admin'));
    const res = await route.GET(req);
    expect(res.status()).toBe(302);
    expect(res.headers.get('location')).toContain('/auth/login');
  });

  it('returns 200 configured true when a provider is configured and at least one user exists', async () => {
    const req = new NextRequest({ url: '/profile/mcp-oauth/route' });
    (verifyToken as jest.Mock).mockResolvedValue(makeUser('cust-1', 'customer'));
    (oauthProvider as jest.Mock).mockResolvedValue({
      issuer: 'https://freshpick.lk/api/mcp',
      resource: '/api/mcp/oauth-provider',
      clientId: 'link-client',
      clientSecret: 'not-a-real-secret',
    });
    (db.findUnique as jest.Mock).mockResolvedValue({ userId: 'cust-1', isBanned: false, role: 'customer' });
    const res = await route.GET(req);
    expect(res.status()).toBe(200);
    expect(res.json()).toEqual({ configured: true, linked: true });
  });

  it('returns 503 when the OAuth provider is not configured', async () => {
    const req = new NextRequest({ url: '/profile/mcp-oauth/route' });
    (verifyToken as jest.Mock).mockResolvedValue(makeUser('x', 'customer'));
    (oauthProvider as jest.Mock).mockResolvedValue(null);
    const res = await route.GET(req);
    expect(res.status()).toBe(503);
  });
});
