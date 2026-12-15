import type { NextRequest } from 'next/server';
import { GET } from '@/app/api/subscriptions/[id]/route';
import prisma from '@/lib/prisma';
import { verifyToken } from '@/lib/auth';

jest.mock('@/lib/auth', () => ({ verifyToken: jest.fn() }));
jest.mock('@/lib/prisma', () => ({
  __esModule: true,
  default: { subscription: { findFirst: jest.fn() } },
}));
jest.mock('@/lib/subscriptionUtils', () => ({
  serializeSubscription: (value: unknown) => value,
  nextWeekday: jest.fn(),
  advanceByFrequency: jest.fn(),
}));

const db = prisma as unknown as { subscription: { findFirst: jest.Mock } };
const authenticate = verifyToken as jest.Mock;
const context = { params: Promise.resolve({ id: 'sub-1' }) };

beforeEach(() => {
  jest.clearAllMocks();
  authenticate.mockResolvedValue({ mongoId: 'owner-1', userId: 'owner-1', role: 'customer' });
});

describe('GET subscription detail', () => {
  it('requires an authenticated owner', async () => {
    authenticate.mockResolvedValue(null);
    const response = await GET({} as NextRequest, context);
    expect(response.status).toBe(401);
    expect(db.subscription.findFirst).not.toHaveBeenCalled();
  });

  it('looks up the subscription within the authenticated account', async () => {
    db.subscription.findFirst.mockResolvedValue(null);
    const response = await GET({} as NextRequest, context);
    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({
      success: false,
      message: 'Subscription not found',
    });
    expect(db.subscription.findFirst).toHaveBeenCalledWith({
      where: { id: 'sub-1', userId: 'owner-1' },
      include: { plan: { include: { contents: true } } },
    });
  });

  it('returns the owner-scoped subscription', async () => {
    const stored = {
      id: 'sub-1',
      status: 'active',
      plan: { id: 'plan-1', name: 'Weekly Basket', contents: [] },
    };
    db.subscription.findFirst.mockResolvedValue(stored);

    const response = await GET({} as NextRequest, context);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ success: true, subscription: stored });
  });

  it('does not leak database failures through the API', async () => {
    const log = jest.spyOn(console, 'error').mockImplementation(() => undefined);
    try {
      db.subscription.findFirst.mockRejectedValue(new Error('connection refused'));
      const response = await GET({} as NextRequest, context);
      expect(response.status).toBe(500);
      expect(await response.json()).toEqual({
        success: false,
        message: 'Failed to fetch subscription',
      });
    } finally {
      log.mockRestore();
    }
  });
});
