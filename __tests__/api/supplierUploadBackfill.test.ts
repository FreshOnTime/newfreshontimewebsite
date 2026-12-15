import type { NextRequest } from 'next/server';
import { POST } from '@/app/api/admin/supplier-uploads/backfill/route';
import prisma from '@/lib/prisma';

jest.mock('@/lib/auth', () => ({ requireAdmin: (handler: unknown) => handler }));
jest.mock('@/lib/prisma', () => ({
  __esModule: true,
  default: { supplierUpload: { findMany: jest.fn(), update: jest.fn() } },
}));

const db = prisma as unknown as { supplierUpload: { findMany: jest.Mock; update: jest.Mock } };
const request = { url: 'https://freshpick.lk/api/admin/supplier-uploads/backfill' } as unknown as NextRequest;
const supplier = {
  name: 'Green Farm', email: 'farm@example.com', phone: '0771234567',
  contactName: 'Nimal Perera', status: 'active',
};

beforeEach(() => {
  jest.clearAllMocks();
  db.supplierUpload.update.mockResolvedValue({});
});

describe('Supplier upload backfill', () => {
  it('backfills missing display fields from the linked supplier', async () => {
    db.supplierUpload.findMany.mockResolvedValue([
      {
        id: 'u1', supplierName: null, supplierCompany: null, supplierEmail: null,
        supplierPhone: null, supplierContactName: null, supplierStatus: null, supplier,
      },
      {
        id: 'u2', supplierName: null, supplierCompany: 'Existing Co', supplierEmail: 'old@example.com',
        supplierPhone: null, supplierContactName: 'Old Contact', supplierStatus: 'inactive', supplier,
      },
      {
        id: 'u3', supplierName: null, supplierCompany: null, supplierEmail: null,
        supplierPhone: null, supplierContactName: null, supplierStatus: null, supplier: null,
      },
    ]);

    const response = await POST(request);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ success: true, updated: 2 });
    expect(db.supplierUpload.findMany).toHaveBeenCalledWith({
      where: { supplierName: null }, include: { supplier: true },
    });
    expect(db.supplierUpload.update).toHaveBeenCalledWith({
      where: { id: 'u1' },
      data: {
        supplierName: 'Green Farm',
        supplierCompany: 'Green Farm',
        supplierEmail: 'farm@example.com',
        supplierPhone: '0771234567',
        supplierContactName: 'Nimal Perera',
        supplierStatus: 'active',
      },
    });
    expect(db.supplierUpload.update).toHaveBeenCalledWith({
      where: { id: 'u2' },
      data: expect.objectContaining({
        supplierCompany: 'Existing Co',
        supplierEmail: 'old@example.com',
        supplierContactName: 'Old Contact',
        supplierStatus: 'inactive',
      }),
    });
    expect(db.supplierUpload.update).not.toHaveBeenCalledWith(expect.objectContaining({ where: { id: 'u3' } }));
  });

  it('returns 500 when the backfill query fails', async () => {
    db.supplierUpload.findMany.mockRejectedValue(new Error('database down'));
    const response = await POST(request);
    expect(response.status).toBe(500);
    expect((await response.json()).error).toBe('Backfill failed');
  });
});
