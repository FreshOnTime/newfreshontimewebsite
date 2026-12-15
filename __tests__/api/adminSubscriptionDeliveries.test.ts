import type { NextRequest } from 'next/server';
import { GET } from '@/app/api/admin/subscription-deliveries/route';
import prisma from '@/lib/prisma';

jest.mock('@/lib/middleware/adminAuth', () => ({ requireAdminSimple: (handler: unknown) => handler }));
jest.mock('@/lib/prisma', () => ({
  __esModule: true,
  default: {
    subscriptionDelivery: { findMany: jest.fn(), count: jest.fn() },
    subscription: { findMany: jest.fn(), count: jest.fn() },
    $transaction: jest.fn(),
  },
}));

const db = prisma as unknown as {
  subscriptionDelivery: { findMany: jest.Mock; count: jest.Mock };
  subscription: { findMany: jest.Mock; count: jest.Mock };
  $transaction: jest.Mock;
};
const request = (query: string) => ({
  url: `https://freshpick.lk/api/admin/subscription-deliveries${query}`,
}) as unknown as NextRequest;

beforeEach(() => {
  jest.clearAllMocks();
  db.$transaction.mockImplementation(async (operations: Promise<unknown>[]) => Promise.all(operations));
  db.subscriptionDelivery.findMany.mockResolvedValue([]);
  db.subscriptionDelivery.count.mockResolvedValue(0);
  db.subscription.findMany.mockResolvedValue([]);
  db.subscription.count.mockResolvedValue(0);
});

describe('Admin subscription deliveries list', () => {
  it('paginates a status-filtered delivery list', async () => {
    db.subscriptionDelivery.findMany.mockResolvedValue([{
      id: 'd1', price: '2500.00', status: 'pending', scheduledFor: new Date('2026-10-08T09:00:00.000Z'),
      order: { id: 'o1', orderNumber: 'FP-1', status: 'pending' },
      subscription: { id: 'sub-1', user: { firstName: 'Nimal', lastName: 'Perera', email: 'nimal@example.com', phoneNumber: '0771234567' } },
    }]);
    db.subscriptionDelivery.count.mockResolvedValue(21);

    const response = await GET(request('?page=2&status=pending'));
    expect(response.status).toBe(200);
    expect(db.subscriptionDelivery.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: { status: 'pending' }, skip: 20, take: 20,
    }));
    const body = await response.json();
    expect(body).toMatchObject({ total: 21, page: 2, pages: 2 });
    expect(body.deliveries[0]).toMatchObject({ _id: 'd1', price: 2500 });
  });

  it('maps blocked subscriptions into the delivery queue shape', async () => {
    db.subscription.findMany.mockResolvedValue([{
      id: 'sub-1', nextDeliveryDate: new Date('2026-10-08T09:00:00.000Z'),
      deliveryAddress: { city: 'Colombo' }, deliverySlotTime: '18:00', fulfillmentError: 'Insufficient stock',
      plan: { name: 'Weekly basket', price: '3000.00', contents: [{ productId: 'p1', units: 2 }] },
      user: { firstName: 'Nimal', lastName: 'Perera', email: 'nimal@example.com', phoneNumber: '0771234567' },
    }]);
    db.subscription.count.mockResolvedValue(1);

    const response = await GET(request('?status=blocked'));
    expect(response.status).toBe(200);
    expect(db.subscription.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: expect.objectContaining({
        status: 'active', fulfillmentError: { not: null }, plan: { isActive: true },
      }),
    }));
    expect((await response.json()).deliveries[0]).toMatchObject({
      id: 'sub-1', blocked: true, version: 0, status: 'blocked',
      planName: 'Weekly basket', price: 3000, fulfillmentError: 'Insufficient stock',
    });
  });

  it('rejects an invalid delivery status', async () => {
    const response = await GET(request('?status=lost'));
    expect(response.status).toBe(400);
    expect(db.subscriptionDelivery.findMany).not.toHaveBeenCalled();
  });

  it('returns 500 when the queue cannot be loaded', async () => {
    db.subscriptionDelivery.findMany.mockRejectedValue(new Error('database down'));
    const response = await GET(request('?page=1'));
    expect(response.status).toBe(500);
    expect((await response.json()).error).toBe('Unable to load deliveries');
  });
});
