import type { NextRequest } from 'next/server';
import { DELETE } from '@/app/api/admin/supplier-uploads/delete/route';
import prisma from '@/lib/prisma';

jest.mock('@/lib/auth', () => ({ requireAdmin: (handler: unknown) => handler }));
jest.mock('@/lib/prisma', () => ({
  __esModule: true,
  default: { supplierUpload: { findUnique: jest.fn(), delete: jest.fn() } },
}));

const db = prisma as unknown as { supplierUpload: { findUnique: jest.Mock; delete: jest.Mock } };
const request = (body: unknown) => ({
  url: 'https://freshpick.lk/api/admin/supplier-uploads/delete',
  json: async () => body,
}) as unknown as NextRequest;
const upload = { id: 'u1', path: null, originalName: 'prices.xlsx' };

beforeEach(() => {
  jest.clearAllMocks();
  db.supplierUpload.findUnique.mockResolvedValue(upload);
  db.supplierUpload.delete.mockResolvedValue(upload);
});

describe('Admin supplier upload deletion', () => {
  it('requires an uploadId', async () => {
    const response = await DELETE(request({}));
    expect(response.status).toBe(400);
    expect((await response.json()).error).toBe('Missing uploadId');
    expect(db.supplierUpload.findUnique).not.toHaveBeenCalled();
  });

  it('returns 404 when the upload does not exist', async () => {
    db.supplierUpload.findUnique.mockResolvedValue(null);
    const response = await DELETE(request({ uploadId: 'missing' }));
    expect(response.status).toBe(404);
    expect(db.supplierUpload.delete).not.toHaveBeenCalled();
  });

  it('deletes the upload row', async () => {
    const response = await DELETE(request({ uploadId: 'u1' }));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ success: true });
    expect(db.supplierUpload.delete).toHaveBeenCalledWith({ where: { id: 'u1' } });
  });
});
