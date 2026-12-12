import type { NextRequest } from 'next/server';
import { GET, PUT } from '@/app/api/admin/suppliers/[id]/route';
import { logAuditAction } from '@/lib/middleware/adminAuth';
import prisma from '@/lib/prisma';

jest.mock('@/lib/middleware/adminAuth', () => ({
  requireAdmin: (handler: unknown) => handler,
  logAuditAction: jest.fn(),
}));
jest.mock('@/lib/prisma', () => ({
  __esModule: true,
  default: { supplier: { findUnique: jest.fn(), findFirst: jest.fn(), updateMany: jest.fn(), findUniqueOrThrow: jest.fn() } },
}));

const db = prisma as unknown as {
  supplier: {
    findUnique: jest.Mock; findFirst: jest.Mock; updateMany: jest.Mock; findUniqueOrThrow: jest.Mock;
  };
};
const supplier = {
  id: 's1', name: 'Green Farm', contactName: 'Nimal Perera', email: 'farm@example.com', phone: '0771234567',
  street: '1 Market Road', city: 'Colombo', state: 'Western', zipCode: '00100', country: 'LK',
  paymentTerms: 'net_30', notes: null, status: 'active', applicationStatus: 'approved',
  reviewVersion: 3, makerPublished: true,
  createdAt: new Date('2026-10-01T00:00:00.000Z'), updatedAt: new Date('2026-10-01T00:00:00.000Z'),
};
const request = (body: unknown) => ({
  url: 'https://freshpick.lk/api/admin/suppliers/s1',
  json: async () => body,
  user: { userId: 'admin-1' },
}) as unknown as NextRequest;
const ctx = { params: Promise.resolve({ id: 's1' }) };

beforeEach(() => {
  jest.clearAllMocks();
  db.supplier.findUnique.mockResolvedValue(supplier);
  db.supplier.updateMany.mockResolvedValue({ count: 1 });
  db.supplier.findUniqueOrThrow.mockResolvedValue({ ...supplier, name: 'Green Farm Organics', paymentTerms: 'net_60', reviewVersion: 4 });
});

describe('Admin supplier detail route', () => {
  it('returns 404 when the supplier does not exist', async () => {
    db.supplier.findUnique.mockResolvedValue(null);
    const response = await GET(request({}), ctx);
    expect(response.status).toBe(404);
    expect((await response.json()).error).toBe('Supplier not found');
  });

  it('rejects unsupported payment terms', async () => {
    const response = await PUT(request({ paymentTerms: 'net-45' }), ctx);
    expect(response.status).toBe(400);
    expect(db.supplier.findUnique).not.toHaveBeenCalled();
  });

  it('rejects a stale review version without writing', async () => {
    const response = await PUT(request({ reviewVersion: 2, name: 'Green Farm Organics' }), ctx);
    expect(response.status).toBe(409);
    expect(db.supplier.updateMany).not.toHaveBeenCalled();
  });

  it('increments the review version and audits the update', async () => {
    const response = await PUT(request({ name: 'Green Farm Organics', paymentTerms: 'net-60' }), ctx);
    expect(response.status).toBe(200);
    expect(db.supplier.updateMany).toHaveBeenCalledWith({
      where: { id: 's1', reviewVersion: 3 },
      data: expect.objectContaining({
        reviewVersion: { increment: 1 },
        name: 'Green Farm Organics',
        paymentTerms: 'net_60',
      }),
    });
    const body = await response.json();
    expect(body.supplier).toMatchObject({ _id: 's1', name: 'Green Farm Organics', paymentTerms: 'net-60' });
    expect(logAuditAction).toHaveBeenCalledWith(
      'admin-1', 'update', 'supplier', 's1', expect.any(Object), expect.any(Object), expect.anything(),
    );
  });
});
