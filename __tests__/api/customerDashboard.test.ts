import type { NextRequest } from 'next/server';
import { GET } from '@/app/api/dashboard/customer/route';
import prisma from '@/lib/prisma';

jest.mock('@/lib/auth', () => ({ requireAuth: (handler: unknown) => handler }));
jest.mock('@/lib/prisma', () => ({
  __esModule: true,
  default: {
    order: { count: jest.fn(), aggregate: jest.fn(), findMany: jest.fn() },
    subscription: { count: jest.fn(), findMany: jest.fn() },
    wishlistItem: { count: jest.fn() },
    bag: { count: jest.fn() },
  },
}));

const db = prisma as unknown as {
  order: { count: jest.Mock; aggregate: jest.Mock; findMany: jest.Mock };
  subscription: { count: jest.Mock; findMany: jest.Mock };
  wishlistItem: { count: jest.Mock };
  bag: { count: jest.Mock };
};
const request = (user?: object) => ({ user, headers: new Headers() }) as unknown as NextRequest;
const recentOrder = {
  id: 'order-1',
  orderNumber: 'FP-1001',
  status: 'delivered',
  paymentStatus: 'paid',
  total: '99.90',
  createdAt: new Date('2026-12-01T10:00:00.000Z'),
  nextDeliveryAt: null,
  scheduleStatus: null,
  _count: { items: 2 },
};
const upcomingOrder = {
  orderNumber: 'FP-1002',
  nextDeliveryAt: new Date('2026-12-15T09:00:00.000Z'),
};
const upcomingSubscription = {
  status: 'active',
  nextDeliveryDate: new Date('2026-12-20T09:00:00.000Z'),
  plan: { name: 'Weekly' },
};

function mockHappyDashboard() {
  db.order.count.mockResolvedValueOnce(12).mockResolvedValueOnce(3);
  db.order.aggregate.mockResolvedValue({ _sum: { total: '1250.50' } });
  db.subscription.count.mockResolvedValue(2);
  db.wishlistItem.count.mockResolvedValue(4);
  db.bag.count.mockResolvedValue(1);
  db.order.findMany.mockResolvedValueOnce([recentOrder]).mockResolvedValueOnce([upcomingOrder]);
  db.subscription.findMany.mockResolvedValue([upcomingSubscription]);
}

describe('GET /api/dashboard/customer', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('returns 401 when the routed request has no authenticated customer', async () => {
    const response = await GET(request());

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ error: 'Authentication required' });
    expect(db.order.count).not.toHaveBeenCalled();
  });

  it('aggregates stats, recent orders, and upcoming deliveries for the authenticated account', async () => {
    mockHappyDashboard();

    const response = await GET(request({ userId: 'user-1', mongoId: 'customer-1', role: 'customer' }));

    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body).toMatchObject({
      success: true,
      data: {
        stats: {
          totalOrders: 12,
          openOrders: 3,
          totalSpent: 1250.5,
          activeSubscriptions: 2,
          wishlistCount: 4,
          savedBags: 1,
        },
        recentOrders: [{ _id: 'order-1', itemCount: 2, total: 99.9, status: 'delivered' }],
      },
    });
    expect(body.data.upcomingDeliveries).toEqual([
      { type: 'order', label: 'Recurring order FP-1002', date: '2026-12-15T09:00:00.000Z' },
      { type: 'subscription', label: 'Weekly subscription', date: '2026-12-20T09:00:00.000Z' },
    ]);
    expect(db.order.count.mock.calls[0][0].where).toMatchObject({ customerId: 'customer-1', isRecurring: false });
    expect(db.order.findMany.mock.calls[0][0].where).toMatchObject({ customerId: 'customer-1', isRecurring: false });
    expect(db.subscription.findMany.mock.calls[0][0].where).toMatchObject({ userId: 'customer-1', status: 'active' });
  });

  it('returns 500 without partial dashboard data when an aggregate query fails', async () => {
    mockHappyDashboard();
    db.order.count.mockReset();
    db.order.count.mockRejectedValue(new Error('database unavailable'));

    const response = await GET(request({ userId: 'user-1', role: 'customer' }));

    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ error: 'Failed to load dashboard' });
  });
});
