import type { NextRequest } from 'next/server';
import { GET } from '@/app/api/admin/subscription-plans/route';
import prisma from '@/lib/prisma';

jest.mock('@/lib/middleware/adminAuth', () => ({ requireAdminSimple: (handler: unknown) => handler }));
jest.mock('@/lib/prisma', () => ({
  __esModule: true,
  default: { subscriptionPlan: { findMany: jest.fn() } },
}));

const db = prisma as unknown as { subscriptionPlan: { findMany: jest.Mock } };
const request = {} as NextRequest;

beforeEach(() => jest.clearAllMocks());

describe('Admin subscription plans list', () => {
  it('serializes plan prices and catalogue contents', async () => {
    db.subscriptionPlan.findMany.mockResolvedValue([
      {
        id: 'plan-1', name: 'Weekly basket', price: '2500.00', originalPrice: '3000.00',
        contents: [{ id: 'c1', productId: 'p1', units: 2, product: { id: 'p1', name: 'Tomatoes', sku: 'TOM' } }],
      },
      { id: 'plan-2', name: 'Flexible', price: null, originalPrice: null, contents: [] },
    ]);

    const response = await GET(request);
    expect(response.status).toBe(200);
    expect(db.subscriptionPlan.findMany).toHaveBeenCalledWith({
      include: { contents: { include: { product: { select: { id: true, name: true, sku: true } } } } },
      orderBy: { price: 'asc' },
    });
    const body = await response.json();
    expect(body.success).toBe(true);
    expect(body.plans[0]).toMatchObject({ _id: 'plan-1', price: 2500, originalPrice: 3000 });
    expect(body.plans[0].contents[0].product).toEqual({ id: 'p1', name: 'Tomatoes', sku: 'TOM' });
    expect(body.plans[1]).toMatchObject({ _id: 'plan-2', price: 0, originalPrice: null });
  });

  it('returns a failure envelope when plans cannot be loaded', async () => {
    db.subscriptionPlan.findMany.mockRejectedValue(new Error('database down'));
    const response = await GET(request);
    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ success: false, message: 'Unable to load subscription plans' });
  });
});
