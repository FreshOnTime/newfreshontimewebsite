import type { NextRequest } from 'next/server';
import { GET, PUT, DELETE } from '@/app/api/admin/orders/[id]/route';
import { logAuditAction } from '@/lib/middleware/adminAuth';
import prisma from '@/lib/prisma';

jest.mock('@/lib/middleware/adminAuth', () => ({
  requireAdmin: (handler: unknown) => handler,
  logAuditAction: jest.fn(),
}));
jest.mock('@/lib/prisma', () => ({
  __esModule: true,
  default: { order: { findUnique: jest.fn() }, $transaction: jest.fn() },
}));

const db = prisma as unknown as { order: { findUnique: jest.Mock }; $transaction: jest.Mock };
const tx = {
  order: { updateMany: jest.fn(), deleteMany: jest.fn(), findUniqueOrThrow: jest.fn() },
  product: { updateMany: jest.fn() },
  orderItem: { deleteMany: jest.fn(), createMany: jest.fn() },
  subscriptionDelivery: { updateMany: jest.fn() },
  subscription: { update: jest.fn() },
};
const item = { id: 'i1', productId: 'p1', sku: 'tomato', name: 'Tomatoes', qty: 2, price: '50.00', total: '100.00' };
const order = {
  id: 'o1', status: 'pending', paymentStatus: 'pending', isRecurring: false,
  updatedAt: new Date('2026-10-01T00:00:00.000Z'), items: [item],
  subtotal: '100.00', tax: '0.00', shipping: '5.00', discount: '0.00', total: '105.00',
  notes: null, trackingNumber: null, shippingAddress: {}, billingAddress: null,
  subscriptionDelivery: null,
  customer: { firstName: 'Nimal', lastName: 'Perera', email: 'nimal@example.com' },
};
const request = (body: unknown) => ({
  url: 'https://freshpick.lk/api/admin/orders/o1',
  json: async () => body,
  user: { userId: 'admin-1' },
}) as unknown as NextRequest;
const ctx = { params: Promise.resolve({ id: 'o1' }) };

beforeEach(() => {
  jest.clearAllMocks();
  db.order.findUnique.mockResolvedValue(order);
  db.$transaction.mockImplementation(async (callback: (value: typeof tx) => unknown) => callback(tx));
  tx.order.updateMany.mockResolvedValue({ count: 1 });
  tx.order.deleteMany.mockResolvedValue({ count: 1 });
  tx.order.findUniqueOrThrow.mockResolvedValue({ ...order, notes: 'Leave at the gate' });
  tx.product.updateMany.mockResolvedValue({ count: 1 });
});

describe('Admin order detail route', () => {
  it('returns 404 when the order does not exist', async () => {
    db.order.findUnique.mockResolvedValue(null);
    const response = await GET(request({}), ctx);
    expect(response.status).toBe(404);
    expect((await response.json()).error).toBe('Order not found');
  });

  it('rejects an invalid status before touching the order', async () => {
    const response = await PUT(request({ status: 'archived' }), ctx);
    expect(response.status).toBe(400);
    expect(db.order.findUnique).not.toHaveBeenCalled();
    expect(db.$transaction).not.toHaveBeenCalled();
  });

  it('updates notes and records an audit entry', async () => {
    const response = await PUT(request({ notes: 'Leave at the gate' }), ctx);
    expect(response.status).toBe(200);
    expect((await response.json()).order).toMatchObject({ _id: 'o1', total: 105, customerName: 'Nimal Perera' });
    expect(tx.order.updateMany).toHaveBeenCalledWith({
      where: { id: 'o1', status: 'pending', updatedAt: order.updatedAt },
      data: { notes: 'Leave at the gate' },
    });
    expect(logAuditAction).toHaveBeenCalledWith(
      'admin-1', 'update', 'order', 'o1', expect.any(Object), expect.any(Object), expect.anything(),
    );
  });

  it('refuses to delete a basket delivery order', async () => {
    db.order.findUnique.mockResolvedValue({ ...order, subscriptionDelivery: { id: 'd1', status: 'confirmed' } });
    const response = await DELETE(request({}), ctx);
    expect(response.status).toBe(409);
    expect((await response.json()).error).toMatch(/basket order history/i);
    expect(db.$transaction).not.toHaveBeenCalled();
  });
});
