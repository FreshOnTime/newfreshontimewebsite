jest.mock('next/server', () => jest.requireActual('next/server'));
import type { NextRequest } from 'next/server';
import { GET } from '@/app/api/admin/analytics/overview/route';
import prisma from '@/lib/prisma';

jest.mock('@/lib/middleware/adminAuth', () => ({ requireAdminSimple: (handler: unknown) => handler }));
jest.mock('@/lib/prisma', () => ({
  __esModule: true,
  default: {
    user: { count: jest.fn() },
    product: { count: jest.fn(), findMany: jest.fn() },
    order: { count: jest.fn(), aggregate: jest.fn(), findMany: jest.fn() },
  },
}));

const db = prisma as unknown as {
  user: { count: jest.Mock };
  product: { count: jest.Mock; findMany: jest.Mock };
  order: { count: jest.Mock; aggregate: jest.Mock; findMany: jest.Mock };
};
const request = {} as unknown as NextRequest;

beforeEach(() => {
  jest.resetAllMocks();
  db.user.count.mockResolvedValue(120);
  db.product.count.mockResolvedValue(34);
  db.order.count.mockResolvedValueOnce(410).mockResolvedValueOnce(7).mockResolvedValueOnce(18);
  db.order.aggregate
    .mockResolvedValueOnce({ _sum: { total: '128450.75' } })
    .mockResolvedValueOnce({ _sum: { total: 32600 } });
  db.product.findMany.mockResolvedValue([
    { stockQty: 0, minStockLevel: 5 },
    { stockQty: 5, minStockLevel: 5 },
    { stockQty: 9, minStockLevel: 4 },
    { stockQty: 11, minStockLevel: 3 },
  ]);
  db.order.findMany.mockResolvedValue([
    { orderNumber: 'FP-1001', nextDeliveryAt: new Date('2026-12-20T04:00:00.000Z'), total: '2500.00', customerId: 'cust-1' },
  ]);
});

describe('Admin analytics overview', () => {
  it('summarises dashboard counters and converts money fields to numbers', async () => {
    const response = await GET(request);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      stats: {
        totalCustomers: 120,
        totalProducts: 34,
        totalOrders: 410,
        totalRevenue: 128450.75,
        lowStockProducts: 2,
        pendingOrders: 7,
        activeRecurring: 18,
        recurringRevenue: 32600,
        upcomingRecurring: [
          { orderNumber: 'FP-1001', nextDeliveryAt: '2026-12-20T04:00:00.000Z', total: 2500, customerId: 'cust-1' },
        ],
      },
    });
    expect(db.user.count).toHaveBeenCalledWith({ where: { role: 'customer' } });
    expect(db.order.aggregate).toHaveBeenNthCalledWith(1, {
      where: { isRecurring: false, OR: [{ status: 'delivered' }, { paymentStatus: 'paid' }] },
      _sum: { total: true },
    });
  });

  it('defaults empty revenue aggregates to zero', async () => {
    db.order.aggregate.mockReset().mockResolvedValue({ _sum: { total: null } });
    db.order.count.mockReset().mockResolvedValue(0);
    db.order.findMany.mockResolvedValue([]);

    expect(await (await GET(request)).json()).toMatchObject({
      stats: { totalOrders: 0, pendingOrders: 0, activeRecurring: 0, totalRevenue: 0, recurringRevenue: 0, upcomingRecurring: [] },
    });
  });

  it('reports aggregate failures generically', async () => {
    db.product.count.mockRejectedValue(new Error('database offline'));
    const response = await GET(request);
    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ error: 'Failed to fetch analytics data' });
  });
});
