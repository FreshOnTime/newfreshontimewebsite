import type { NextRequest } from 'next/server';
import { GET, POST } from '@/app/api/subscription-plans/route';
import prisma from '@/lib/prisma';
import { loadActiveSubscriptionPlans } from '@/lib/storefrontData';

jest.mock('@/lib/middleware/adminAuth', () => ({
  requireAdminSimple: (handler: unknown) => handler,
}));
jest.mock('@/lib/storefrontData', () => ({ loadActiveSubscriptionPlans: jest.fn() }));
jest.mock('@/lib/prisma', () => ({
  __esModule: true,
  default: {
    subscriptionPlan: { create: jest.fn() },
    $transaction: jest.fn(),
  },
}));

const db = prisma as unknown as {
  subscriptionPlan: { create: jest.Mock };
  $transaction: jest.Mock;
};
const loadPlans = loadActiveSubscriptionPlans as jest.Mock;
const tx = {
  product: { findMany: jest.fn() },
  subscriptionPlan: { create: jest.fn() },
};

const request = (body: unknown) => ({ json: async () => body }) as unknown as NextRequest;
const validBody = (overrides: Record<string, unknown> = {}) => ({
  name: 'Weekly Basket',
  description: 'Fresh seasonal produce every week.',
  shortDescription: 'Weekly produce',
  price: 2500,
  frequency: 'weekly',
  isActive: true,
  isFeatured: false,
  inventoryManaged: false,
  contents: [],
  ...overrides,
});

beforeEach(() => {
  jest.clearAllMocks();
  db.$transaction.mockImplementation(async (callback: (value: typeof tx) => unknown) => callback(tx));
  tx.product.findMany.mockResolvedValue([]);
  tx.subscriptionPlan.create.mockResolvedValue({
    id: 'plan-1',
    name: 'Weekly Basket',
    price: 2500,
    originalPrice: null,
    contents: [],
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
  });
});

describe('/api/subscription-plans', () => {
  it('lists active plans and reports catalogue failures', async () => {
    loadPlans.mockResolvedValueOnce([{ _id: 'plan-1', name: 'Weekly Basket' }]);
    const listed = await GET();
    expect(listed.status).toBe(200);
    expect(await listed.json()).toEqual({
      success: true,
      plans: [{ _id: 'plan-1', name: 'Weekly Basket' }],
    });

    const log = jest.spyOn(console, 'error').mockImplementation(() => undefined);
    try {
      loadPlans.mockRejectedValueOnce(new Error('database unavailable'));
      const failed = await GET();
      expect(failed.status).toBe(500);
      expect(await failed.json()).toEqual({
        success: false,
        message: 'Failed to fetch subscription plans',
      });
    } finally {
      log.mockRestore();
    }
  });

  it('rejects incomplete plan payloads before opening a transaction', async () => {
    const response = await POST(request({ name: 'Weekly Basket' }));
    expect(response.status).toBe(400);
    expect(db.$transaction).not.toHaveBeenCalled();
  });

  it('rejects names that cannot form a slug and duplicate plan names', async () => {
    const blankSlug = await POST(request(validBody({ name: '!!!' })));
    expect(blankSlug.status).toBe(400);
    expect(await blankSlug.json()).toMatchObject({
      success: false,
      message: 'Choose a plan name that can form a URL.',
    });
    expect(db.$transaction).not.toHaveBeenCalled();

    tx.subscriptionPlan.create.mockRejectedValueOnce({ code: 'P2002' });
    const duplicate = await POST(request(validBody()));
    expect(duplicate.status).toBe(409);
    expect(await duplicate.json()).toMatchObject({
      success: false,
      message: 'A plan with this name already exists',
    });
  });

  it('creates a plan with a derived slug and the default image', async () => {
    const response = await POST(request(validBody()));
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      success: true,
      plan: { _id: 'plan-1', name: 'Weekly Basket', price: 2500 },
    });
    expect(tx.subscriptionPlan.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        name: 'Weekly Basket',
        slug: 'weekly-basket',
        image: '/images/subscription-default.jpg',
        contents: { create: [] },
      }),
      include: { contents: true },
    });
  });
});
