import type { NextRequest } from 'next/server';
import { GET } from '@/app/api/admin/supplier-uploads/by-supplier/[id]/route';
import prisma from '@/lib/prisma';

jest.mock('@/lib/auth', () => ({ requireAdmin: (handler: unknown) => handler }));
jest.mock('@/lib/prisma', () => ({
  __esModule: true,
  default: { supplierUpload: { findMany: jest.fn() }, supplier: { findUnique: jest.fn() } },
}));

const db = prisma as unknown as {
  supplierUpload: { findMany: jest.Mock };
  supplier: { findUnique: jest.Mock };
};
const upload = {
  id: 'u1', supplierId: 's1', supplierName: null, supplierCompany: null, supplierEmail: null,
  supplierPhone: null, supplierContactName: null, supplierStatus: null, originalName: 'prices.xlsx',
  filename: 'stored.xlsx', mimeType: 'application/vnd.ms-excel', size: 1024, path: '/uploads/stored.xlsx',
  preview: null, createdAt: new Date('2026-10-01T00:00:00.000Z'),
};
const request = { url: 'https://freshpick.lk/api/admin/supplier-uploads/by-supplier/s1' } as unknown as NextRequest;
const ctx = { params: Promise.resolve({ id: 's1' }) };

beforeEach(() => {
  jest.clearAllMocks();
  db.supplierUpload.findMany.mockResolvedValue([upload, { ...upload, id: 'u2', supplierName: 'Cached Name' }]);
  db.supplier.findUnique.mockResolvedValue({ name: 'Green Farm' });
});

describe('Admin supplier uploads by supplier', () => {
  it('lists uploads with a supplier name fallback', async () => {
    const response = await GET(request, ctx);
    expect(response.status).toBe(200);
    expect(db.supplierUpload.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: { supplierId: 's1' }, orderBy: { createdAt: 'desc' },
    }));
    const body = await response.json();
    expect(body.data[0]).toMatchObject({ _id: 'u1', supplierName: 'Green Farm' });
    expect(body.data[1]).toMatchObject({ _id: 'u2', supplierName: 'Cached Name' });
  });

  it('returns null supplier names when the supplier record is gone', async () => {
    db.supplier.findUnique.mockResolvedValue(null);
    const response = await GET(request, ctx);
    expect(response.status).toBe(200);
    expect((await response.json()).data[0].supplierName).toBeNull();
  });

  it('returns 500 when uploads cannot be listed', async () => {
    db.supplierUpload.findMany.mockRejectedValue(new Error('database down'));
    const response = await GET(request, ctx);
    expect(response.status).toBe(500);
    expect((await response.json()).error).toBe('Failed to list uploads');
  });
});
