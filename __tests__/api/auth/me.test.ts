import type { NextRequest } from 'next/server';
import { GET } from '@/app/api/auth/me/route';
import { verifyToken } from '@/lib/jwt';
import { readRefreshSession } from '@/lib/sessionPolicy';
import prisma from '@/lib/prisma';

jest.mock('@/lib/jwt', () => ({ verifyToken: jest.fn() }));
jest.mock('@/lib/sessionPolicy', () => ({ readRefreshSession: jest.fn() }));
jest.mock('@/lib/prisma', () => ({ __esModule: true, default: { user: { findUnique: jest.fn() } } }));

const db = prisma as unknown as { user: { findUnique: jest.Mock } };
const readSession = readRefreshSession as jest.Mock;
const request = (accessToken?: string, refreshToken?: string) => ({
  cookies: {
    get: (name: string) => {
      const value = name === 'accessToken' ? accessToken : name === 'refreshToken' ? refreshToken : undefined;
      return value ? { value } : undefined;
    },
  },
}) as unknown as NextRequest;

const address = {
  id: 'addr-1',
  recipientName: 'Customer Example',
  streetAddress: '1 Market Road',
  streetAddress2: '',
  town: 'Colombo',
  city: 'Colombo',
  state: 'Western',
  postalCode: '00100',
  countryCode: 'LK',
  phoneNumber: '+94771234567',
  type: 'Home',
  isRegistration: true,
};
const dbUser = {
  id: 'user-1',
  firstName: 'Customer',
  lastName: 'Example',
  email: 'customer@example.com',
  phoneNumber: '+94771234567',
  role: 'customer',
  secondaryRoles: [],
  supplierId: null,
  supabaseAuthId: null,
  isEmailVerified: true,
  isPhoneVerified: true,
  giftCardBalance: '125.50',
  addresses: [address],
  isBanned: false,
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
  updatedAt: new Date('2026-12-01T00:00:00.000Z'),
};

describe('GET /api/auth/me', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    readSession.mockReturnValue({ token: 'refresh-1', expiresAt: 1893456000 });
  });

  it('reports that no refresh is available when the session cookie is missing', async () => {
    readSession.mockReturnValue(null);

    const response = await GET(request(undefined, undefined));

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ error: 'User not authenticated', canRefresh: false });
    expect(db.user.findUnique).not.toHaveBeenCalled();
  });

  it('rejects an invalid access token while still advertising refresh capability', async () => {
    (verifyToken as jest.Mock).mockImplementation(() => {
      throw new Error('expired');
    });

    const response = await GET(request('stale-access', 'fp1.session'));

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ error: 'User not authenticated', canRefresh: true });
  });

  it('rejects banned accounts without leaking profile data', async () => {
    (verifyToken as jest.Mock).mockReturnValue({ userId: 'user-1', type: 'access' });
    db.user.findUnique.mockResolvedValue({ ...dbUser, isBanned: true });

    const response = await GET(request('access', 'fp1.session'));

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ error: 'User not authenticated', canRefresh: true });
  });

  it('returns the customer profile with its registration address in the legacy shape', async () => {
    (verifyToken as jest.Mock).mockReturnValue({ userId: 'user-1', type: 'access' });
    db.user.findUnique.mockResolvedValue(dbUser);

    const response = await GET(request('access', 'fp1.session'));

    expect(response.status).toBe(200);
    expect(db.user.findUnique).toHaveBeenCalledWith({ where: { id: 'user-1' }, include: { addresses: true } });
    expect(await response.json()).toMatchObject({
      message: 'User retrieved successfully',
      user: {
        _id: 'user-1',
        userId: 'user-1',
        sessionExpiresAt: 1893456000,
        firstName: 'Customer',
        email: 'customer@example.com',
        role: 'customer',
        managedAuth: false,
        giftCardBalance: 125.5,
        registrationAddress: {
          streetAddress: '1 Market Road',
          city: 'Colombo',
          countryCode: 'LK',
          type: 'Home',
        },
      },
    });
  });

  it('returns 500 when the profile lookup fails', async () => {
    (verifyToken as jest.Mock).mockReturnValue({ userId: 'user-1', type: 'access' });
    db.user.findUnique.mockRejectedValue(new Error('database unavailable'));

    const response = await GET(request('access', 'fp1.session'));

    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ error: 'Internal server error' });
  });
});
