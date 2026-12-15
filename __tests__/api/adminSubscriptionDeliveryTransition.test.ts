import type { NextRequest } from 'next/server';
import { PATCH } from '@/app/api/admin/subscription-deliveries/[id]/route';
import prisma from '@/lib/prisma';

jest.mock('@/lib/middleware/adminAuth', () => ({ requireAdmin: (handler: unknown) => handler }));
jest.mock('@/lib/prisma', () => ({
  __esModule: true,
  default: { $transaction: jest.fn() },
}));

const db = prisma as unknown as { $transaction: jest.Mock };
const tx = {
  subscriptionDelivery: { findUnique: jest.fn(), updateMany: jest.fn(), findUniqueOrThrow: jest.fn() },
  order: { updateMany: jest.fn() },
  product: { updateMany: jest.fn() },
  subscription: { update: jest.fn() },
};
const delivery = {
  id: 'd1', subscriptionId: 'sub-1', status: 'pending', version: 2,
  price: '2500.00', scheduledFor: new Date('2026-10-08T09:00:00.000Z'),
};
const request = (body: unknown) => ({
  url: 'https://freshpick.lk/api/admin/subscription-deliveries/d1',
  json: async () => body,
  user: { userId: 'admin-1' },
}) as unknown as NextRequest;
const ctx = { params: Promise.resolve({ id: 'd1' }) };

beforeEach(() => {
  jest.clearAllMocks();
  db.$transaction.mockImplementation(async (callback: (value: typeof tx) => unknown) => callback(tx));
  tx.subscriptionDelivery.findUnique.mockResolvedValue(delivery);
  tx.subscriptionDelivery.updateMany.mockResolvedValue({ count: 1 });
  tx.subscriptionDelivery.findUniqueOrThrow.mockResolvedValue({ ...delivery, status: 'confirmed', version: 3 });
});

describe('Admin subscription delivery transition', () => {
  it('rejects an unknown action before opening a transaction', async () => {
    const response = await PATCH(request({ action: 'ship', version: 2 }), ctx);
    expect(response.status).toBe(400);
    expect(db.$transaction).not.toHaveBeenCalled();
  });

  it('returns 404 when the delivery does not exist', async () => {
    tx.subscriptionDelivery.findUnique.mockResolvedValue(null);
    const response = await PATCH(request({ action: 'confirm', version: 2 }), ctx);
    expect(response.status).toBe(404);
    expect((await response.json()).error).toBe('Delivery not found');
  });

  it('rejects a stale version without claiming the delivery', async () => {
    const response = await PATCH(request({ action: 'confirm', version: 1 }), ctx);
    expect(response.status).toBe(409);
    expect(tx.subscriptionDelivery.updateMany).not.toHaveBeenCalled();
  });

  it('confirms the stored version and serializes the price', async () => {
    const response = await PATCH(request({ action: 'confirm', version: 2 }), ctx);
    expect(response.status).toBe(200);
    expect(tx.subscriptionDelivery.updateMany).toHaveBeenCalledWith({
      where: { id: 'd1', status: 'pending', version: 2 },
      data: { status: 'confirmed', version: { increment: 1 } },
    });
    expect((await response.json()).delivery).toMatchObject({ _id: 'd1', status: 'confirmed', price: 2500 });
  });
});
