import type { NextRequest } from 'next/server';
import { POST } from '@/app/api/admin/supplier-uploads/resolve/route';
import prisma from '@/lib/prisma';

jest.mock('@/lib/auth', () => ({ requireAdmin: (handler: unknown) => handler }));
jest.mock('@/lib/prisma', () => ({
  __esModule: true,
  default: { supplierUpload: { findUnique: jest.fn(), update: jest.fn() } },
}));

const db = prisma as unknown as { supplierUpload: { findUnique: jest.Mock; update: jest.Mock } };
const request = (body: unknown) => ({
  url: 'https://freshpick.lk/api/admin/supplier-uploads/resolve',
  json: async () => body,
}) as unknown as NextRequest;
const supplier = {
  name: 'Green Farm', email: 'farm@example.com', phone: '0771234567',
  contactName: 'Nimal Perera', status: 'active',
};
const upload = {
  id: 'u1', supplierName: null, supplierCompany: 'Old Co', supplierEmail: null,
  supplierPhone: null, supplierContactName: null, supplierStatus: null, supplier,
};

beforeEach(() => jest.clearAllMocks());

describe('Admin supplier upload resolve', () => {
  it('requires an uploadId', async () => {
    const response = await POST(request({}));
    expect(response.status).toBe(400);
    expect((await response.json()).error).toBe('Missing uploadId');
    expect(db.supplierUpload.findUnique).not.toHaveBeenCalled();
  });

  it('returns 404 when the upload does not exist', async () => {
    db.supplierUpload.findUnique.mockResolvedValue(null);
    const response = await POST(request({ uploadId: 'missing' }));
    expect(response.status).toBe(404);
    expect(db.supplierUpload.update).not.toHaveBeenCalled();
  });

  it('persists the authoritative supplier display fields', async () => {
    db.supplierUpload.findUnique.mockResolvedValue(upload);
    db.supplierUpload.update.mockResolvedValue({
      ...upload, supplierName: 'Green Farm', supplierCompany: 'Green Farm',
      supplierEmail: 'farm@example.com', supplierPhone: '0771234567',
      supplierContactName: 'Nimal Perera', supplierStatus: 'active',
    });

    const response = await POST(request({ uploadId: 'u1' }));
    expect(response.status).toBe(200);
    expect(db.supplierUpload.findUnique).toHaveBeenCalledWith({
      where: { id: 'u1' }, include: { supplier: true },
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
    expect((await response.json()).upload).toMatchObject({ _id: 'u1', supplierCompany: 'Green Farm' });
  });
});
