import type { NextRequest } from 'next/server';
import { GET, PATCH } from '@/app/api/admin/orders/recurring/[id]/route';
import { logAuditAction } from '@/lib/middleware/adminAuth';
import prisma from '@/lib/prisma';

jest.mock('@/lib/middleware/adminAuth', () => ({
  requireAdmin: (handler: unknown) => handler,
  logAuditAction: jest.fn(),
}));
jest.mock('@/lib/services/mailService', () => ({ sendOrderEmail: jest.fn() }));
jest.mock('@/lib/prisma', () => ({
  __esModule: true,
  default: { order: { findUnique: jest.fn(), update: jest.fn() } },
}));

const db = prisma as unknown as { order: { findUnique: jest.Mock; update: jest.Mock } };
const recurring = {
  id: 'schedule-1', customerId: 'customer-1', isRecurring: true, status: 'pending',
  paymentStatus: 'pending', scheduleStatus: 'active', updatedAt: new Date('2026-10-01T00:00:00.000Z'),
  nextDeliveryAt: new Date('2026-11-01T09:00:00.000Z'),
  subtotal: '100.00', tax: '0.00', shipping: '0.00', discount: '0.00', total: '100.00',
  recurrence: { rruleString: 'DTSTART:20261001T090000Z\nRRULE:FREQ=MONTHLY;BYMONTHDAY=1' },
  items: [{ id: 'i1', productId: 'p1', sku: 'tomato', name: 'Tomatoes', qty: 2, price: '50.00', total: '100.00' }],
  shippingAddress: {}, billingAddress: null,
  customer: { firstName: 'Nimal', lastName: 'Perera', email: 'nimal@example.com', phoneNumber: '0771234567' },
};
const request = (body: unknown) => ({
  url: 'https://freshpick.lk/api/admin/orders/recurring/schedule-1',
  json: async () => body,
  user: { userId: 'admin-1', role: 'admin' },
}) as unknown as NextRequest;
const ctx = { params: Promise.resolve({ id: 'schedule-1' }) };

beforeEach(() => {
  jest.clearAllMocks();
  db.order.findUnique.mockResolvedValue(recurring);
  db.order.update.mockImplementation(async ({ data }: { data: Record<string, unknown> }) => ({ ...recurring, ...data }));
});

describe('Admin recurring order detail route', () => {
  it('returns 404 when the recurring order does not exist', async () => {
    db.order.findUnique.mockResolvedValue(null);
    const response = await GET(request({}), ctx);
    expect(response.status).toBe(404);
    expect((await response.json()).error).toBe('Recurring order not found');
  });

  it('rejects a non-recurring order', async () => {
    db.order.findUnique.mockResolvedValue({ ...recurring, isRecurring: false });
    const response = await GET(request({}), ctx);
    expect(response.status).toBe(400);
    expect((await response.json()).error).toBe('Order is not a recurring order');
  });

  it('validates the action before loading the schedule', async () => {
    const response = await PATCH(request({ action: 'archive' }), ctx);
    expect(response.status).toBe(400);
    expect(db.order.findUnique).not.toHaveBeenCalled();
    expect(db.order.update).not.toHaveBeenCalled();
  });

  it('pauses the schedule and audits the change', async () => {
    const response = await PATCH(request({ action: 'pause' }), ctx);
    expect(response.status).toBe(200);
    expect(db.order.update).toHaveBeenCalledWith(expect.objectContaining({
      where: { id: 'schedule-1' },
      data: { scheduleStatus: 'paused' },
    }));
    expect((await response.json()).data.scheduleStatus).toBe('paused');
    expect(logAuditAction).toHaveBeenCalledWith(
      'admin-1', 'pause', 'order', 'schedule-1', expect.any(Object), expect.any(Object), expect.anything(),
    );
  });
});
