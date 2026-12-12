import { NextRequest } from 'next/server';
import { verifyToken } from '@/lib/auth';
import { oauthProvider } from '@/lib/mcp/oauth';

jest.mock('@/lib/prisma', () => ({
  __esModule: true,
  default: {
    findUnique: jest.fn(),
    count: jest.fn().mockReturnValue(0),
    deleteMany: jest.fn(),
    upsert: jest.fn(),
  },
}));

jest.mock('@/lib/auth', () => ({ verifyToken: jest.fn }));

const db = {
  findUnique: jest.fn(),
  count: jest.fn().mockReturnValue(0),
  deleteMany: jest.fn(),
  upsert: jest.fn(),
};

const linkRoute = require('../../app/api/profile/mcp-oauth/link/route').default;

function makeUser(userId: string, role: string): any {
  return { userId, email: `user${userId}@example.invalid`, role, secondaryRoles: [] };
}

beforeEach(() => {
  jest.clearAllMocks();
});

describe('profile/mcp-oauth/link/GET', () => {
  it('redirects to /auth/login when no valid token is found', async () => {
    const req = new NextRequest({ url: '/profile/mcp-oauth/link' });
    (verifyToken as jest.Mock).mockResolvedValue(null);
    const res = await linkRoute.GET(req);
    expect(res.status()).toBe(302);
    expect(res.headers.get('location')).toContain('/auth/login');
  });

  it('returns 503 when the OAuth provider is not configured', async () => {
    const req = new NextRequest({ url: '/profile/mcp-oauth/link' });
    (verifyToken as jest.Mock).mockResolvedValue(makeUser('x', 'customer'));
    (oauthProvider as jest.Mock).mockResolvedValue(null);
    const res = await linkRoute.GET(req);
    expect(res.status()).toBe(503);
  });

  it('returns 401 when the user role is not customer', async () => {
    const req = new NextRequest({ url: '/profile/mcp-oauth/link' });
    (verifyToken as jest.Mock).mockResolvedValue(makeUser('other-user', 'admin'));
    (oauthProvider as jest.Mock).mockResolvedValue({
      issuer: 'https://freshpick.lk/api/mcp',
      resource: '/api/mcp/oauth-provider',
      clientId: 'link-client',
      clientSecret: 'not-a-real-secret',
    });
    const res = await linkRoute.GET(req);
    expect(res.status()).toBe(302);
    expect(res.headers.get('location')).toContain('/auth/login');
  });

  it('links the provider account after a successful token exchange', async () => {
    const req = new NextRequest({ url: '/profile/mcp-oauth/link' });
    (verifyToken as jest.Mock).mockResolvedValue(makeUser('cust-1', 'customer'));
    (oauthProvider as jest.Mock).mockResolvedValue({
      issuer: 'https://freshpick.lk/api/mcp',
      resource: '/api/mcp/oauth-provider',
      clientId: 'link-client',
      clientSecret: 'not-a-real-secret',
    });
    (db.findUnique as jest.Mock).mockResolvedValue({
      userId: 'cust-1',
      isBanned: false,
      role: 'customer',
    });
    (db.upsert as jest.Mock).mockResolvedValue({ id: 'oauth-identity-1' });
    const res = await linkRoute.GET(req);
    expect(res.status()).toBe(302);
    expect(res.headers.get('location')).toContain('/linked');
  });
});
