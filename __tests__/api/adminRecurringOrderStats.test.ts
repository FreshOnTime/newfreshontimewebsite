import type { NextRequest } from 'next/server';
import { GET } from '@/app/api/admin/orders/recurring/stats/route';
import prisma from '@/lib/prisma';

jest.mock('@/lib/middleware/adminAuth', () => ({ requireAdminSimple: (handler: unknown) => handler }));
jest.mock('@/lib/prisma', () => ({
  __esModule: true,
  default: { order: { findMany: jest.fn(), count: jest.fn() } },
}));

const db = prisma as unknown as { order: { findMany: jest.Mock; count: jest.Mock } };
const request = {} as NextRequest;

beforeEach(() => {
  jest.clearAllMocks();
  db.order.count.mockResolvedValue(0);
});

describe('Admin recurring order statistics', () => {
  it('aggregates schedule states and upcoming deliveries', async () => {
    db.order.findMany.mockResolvedValue([
      { scheduleStatus: 'active', total: '100.00' },
      { scheduleStatus: 'active', total: '50.50' },
      { scheduleStatus: 'paused', total: '25.00' },
      { scheduleStatus: 'ended', total: '10.00' },
    ]);
    db.order.count.mockResolvedValue(2);

    const response = await GET(request);
    expect(response.status).toBe(200);
    expect((await response.json()).data).toEqual({
      totalRecurringOrders: 4,
      activeOrders: 2,
      pausedOrders: 1,
      endedOrders: 1,
      totalValue: 185.5,
      averageOrderValue: 46.375,
      upcomingDeliveries: 2,
    });
    expect(db.order.findMany).toHaveBeenCalledWith({
      where: { isRecurring: true },
      select: { scheduleStatus: true, total: true },
    });
    expect(db.order.count).toHaveBeenCalledWith(expect.objectContaining({
      where: expect.objectContaining({ isRecurring: true, scheduleStatus: 'active' }),
    }));
  });

  it('returns zeroed averages when no recurring orders exist', async () => {
    db.order.findMany.mockResolvedValue([]);
    const response = await GET(request);
    expect(response.status).toBe(200);
    expect((await response.json()).data).toMatchObject({
      totalRecurringOrders: 0,
      totalValue: 0,
      averageOrderValue: 0,
    });
  });

  it('returns 500 when the statistics query fails', async () => {
    db.order.findMany.mockRejectedValue(new Error('database down'));
    const response = await GET(request);
    expect(response.status).toBe(500);
    expect((await response.json()).error).toBe('Failed to fetch recurring order statistics');
  });
});
