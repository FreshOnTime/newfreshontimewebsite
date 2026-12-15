import type { NextRequest } from 'next/server';
import { GET, PUT, DELETE } from '@/app/api/subscription-plans/[id]/route';
import prisma from '@/lib/prisma';

jest.mock('@/lib/middleware/adminAuth', () => ({
  requireAdmin: (handler: unknown) => handler,
}));
jest.mock('@/lib/prisma', () => ({
  __esModule: true,
  default: {
    subscriptionPlan: { findUnique: jest.fn(), delete: jest.fn() },
    subscription: { count: jest.fn() },
    $transaction: jest.fn(),
  },
}));

const db = prisma as unknown as {
  subscriptionPlan: { findUnique: jest.Mock; delete: jest.Mock };
  subscription: { count: jest.Mock };
  $transaction: jest.Mock;
};

const tx = {
  subscriptionPlan: {
    findUnique: jest.fn(),
    updateMany: jest.fn(),
    findUniqueOrThrow: jest.fn(),
  },
  planContent: { deleteMany: jest.fn(), createMany: jest.fn() },
  product: { findMany: jest.fn() },
};

const context = { params: Promise.resolve({ id: 'plan-1' }) };
const request = (body: unknown) => ({ json: async () => body }) as unknown as NextRequest;
const version = '2026-01-02T03:04:05.000Z';
const existing = {
  id: 'plan-1',
  name: 'Weekly Basket',
  price: 2500,
  originalPrice: null,
  currentSubscribers: 2,
  inventoryManaged: false,
  contents: [],
  updatedAt: new Date('2026-01-01T00:00:00.000Z'),
};
const updatedPlan = {
  ...existing,
  name: 'Updated Basket',
  contents: [{ id: 'content-1', name: 'Tomatoes', quantity: '1 kg' }],
  updatedAt: new Date('2026-01-03T00:00:00.000Z'),
};

beforeEach(() => {
  jest.clearAllMocks();
  db.$transaction.mockImplementation(async (callback: (value: typeof tx) => unknown) => callback(tx));
  db.subscriptionPlan.findUnique.mockResolvedValue(existing);
  db.subscriptionPlan.delete.mockResolvedValue(existing);
  db.subscription.count.mockResolvedValue(0);
  tx.subscriptionPlan.findUnique.mockResolvedValue(existing);
  tx.subscriptionPlan.updateMany.mockResolvedValue({ count: 1 });
  tx.subscriptionPlan.findUniqueOrThrow.mockResolvedValue(updatedPlan);
  tx.planContent.deleteMany.mockResolvedValue({ count: 0 });
  tx.planContent.createMany.mockResolvedValue({ count: 1 });
  tx.product.findMany.mockResolvedValue([]);
});

describe('/api/subscription-plans/[id]', () => {
  it('returns a plan or a 404 for an unknown id', async () => {
    db.subscriptionPlan.findUnique.mockResolvedValueOnce(existing);
    const found = await GET({} as NextRequest, context);
    expect(found.status).toBe(200);
    expect(await found.json()).toMatchObject({
      success: true,
      plan: { _id: 'plan-1', name: 'Weekly Basket', price: 2500 },
    });

    db.subscriptionPlan.findUnique.mockResolvedValueOnce(null);
    const missing = await GET({} as NextRequest, context);
    expect(missing.status).toBe(404);
    expect(await missing.json()).toMatchObject({
      success: false,
      message: 'Subscription plan not found',
    });
  });

  it('rejects invalid updates, then replaces contents inside the versioned transaction', async () => {
    expect((await PUT(request({}), context)).status).toBe(400);
    expect((await PUT(request({ name: 'Weekly', version: 'not-a-date' }), context)).status).toBe(400);
    expect(db.$transaction).not.toHaveBeenCalled();

    const response = await PUT(
      request({
        name: 'Updated Basket',
        version,
        contents: [{ name: 'Tomatoes', quantity: '1 kg' }],
      }),
      context,
    );
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      success: true,
      plan: { _id: 'plan-1', name: 'Updated Basket' },
    });
    expect(tx.subscriptionPlan.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'plan-1', updatedAt: new Date(version) },
        data: expect.objectContaining({ name: 'Updated Basket', updatedAt: expect.any(Date) }),
      }),
    );
    expect(tx.planContent.deleteMany).toHaveBeenCalledWith({ where: { planId: 'plan-1' } });
    expect(tx.planContent.createMany).toHaveBeenCalledWith({
      data: [expect.objectContaining({ name: 'Tomatoes', planId: 'plan-1' })],
    });
  });

  it('guards capacity, missing plans, and concurrent edits during update', async () => {
    tx.subscriptionPlan.findUnique.mockResolvedValueOnce(null);
    const missing = await PUT(request({ name: 'Updated', version }), context);
    expect(missing.status).toBe(404);
    expect(await missing.json()).toMatchObject({
      success: false,
      message: 'Subscription plan not found',
    });

    tx.subscriptionPlan.findUnique.mockResolvedValueOnce({ ...existing, currentSubscribers: 10 });
    const overCapacity = await PUT(request({ maxSubscribers: 5, version }), context);
    expect(overCapacity.status).toBe(400);
    expect(await overCapacity.json()).toMatchObject({
      success: false,
      message: expect.stringContaining('Capacity cannot be lower'),
    });
    expect(tx.subscriptionPlan.updateMany).not.toHaveBeenCalled();

    tx.subscriptionPlan.findUnique.mockResolvedValueOnce(existing);
    tx.subscriptionPlan.updateMany.mockResolvedValueOnce({ count: 0 });
    const stale = await PUT(request({ name: 'Updated', version }), context);
    expect(stale.status).toBe(409);
    expect(await stale.json()).toMatchObject({
      success: false,
      message: expect.stringContaining('changed'),
    });
  });

  it('refuses to delete a plan with subscription history and deletes an unused plan', async () => {
    db.subscriptionPlan.findUnique.mockResolvedValueOnce(null);
    expect((await DELETE({} as NextRequest, context)).status).toBe(404);
    expect(db.subscriptionPlan.delete).not.toHaveBeenCalled();

    db.subscriptionPlan.findUnique.mockResolvedValueOnce({ id: 'plan-1' });
    db.subscription.count.mockResolvedValueOnce(3);
    const inUse = await DELETE({} as NextRequest, context);
    expect(inUse.status).toBe(409);
    expect(await inUse.json()).toMatchObject({ success: false, message: expect.stringContaining('history') });
    expect(db.subscriptionPlan.delete).not.toHaveBeenCalled();

    db.subscriptionPlan.findUnique.mockResolvedValueOnce({ id: 'plan-1' });
    db.subscription.count.mockResolvedValueOnce(0);
    const deleted = await DELETE({} as NextRequest, context);
    expect(deleted.status).toBe(200);
    expect(await deleted.json()).toMatchObject({
      success: true,
      message: 'Subscription plan deleted successfully',
    });
    expect(db.subscriptionPlan.delete).toHaveBeenCalledWith({ where: { id: 'plan-1' } });
  });
});
