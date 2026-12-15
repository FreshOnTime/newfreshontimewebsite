import type { NextRequest } from 'next/server';
import path from 'path';
import fs from 'fs';
import { DELETE } from '@/app/api/suppliers/upload/delete/route';
import prisma from '@/lib/prisma';

jest.mock('@/lib/auth', () => ({ requireAuth: (handler: unknown) => handler }));
jest.mock('@/lib/prisma', () => ({
  __esModule: true,
  default: {
    user: { findUnique: jest.fn() },
    supplierUpload: { findFirst: jest.fn(), deleteMany: jest.fn() },
  },
}));
jest.mock('fs', () => ({
  __esModule: true,
  default: { promises: { unlink: jest.fn() } },
}));

const db = prisma as unknown as {
  user: { findUnique: jest.Mock };
  supplierUpload: { findFirst: jest.Mock; deleteMany: jest.Mock };
};
const unlink = fs.promises.unlink as unknown as jest.Mock;

const request = (body: unknown, user: unknown = { userId: 'user-1' }) => ({
  user,
  headers: new Headers(),
  json: async () => body,
}) as unknown as NextRequest;

beforeEach(() => {
  jest.clearAllMocks();
  db.user.findUnique.mockResolvedValue({ supplierId: 'sup-1' });
  db.supplierUpload.findFirst.mockResolvedValue(null);
  db.supplierUpload.deleteMany.mockResolvedValue({ count: 1 });
  unlink.mockResolvedValue(undefined);
});

describe('DELETE supplier upload', () => {
  it('requires an authenticated account linked to a supplier', async () => {
    const anonymous = await DELETE(request({ uploadId: 'upload-1' }, null), undefined);
    expect(anonymous.status).toBe(401);
    expect(db.supplierUpload.findFirst).not.toHaveBeenCalled();

    db.user.findUnique.mockResolvedValueOnce({ supplierId: null });
    const unlinked = await DELETE(request({ uploadId: 'upload-1' }), undefined);
    expect(unlinked.status).toBe(403);
    expect(await unlinked.json()).toEqual({ error: 'User is not linked to a supplier account' });
    expect(db.supplierUpload.findFirst).not.toHaveBeenCalled();
    expect(unlink).not.toHaveBeenCalled();
  });

  it('rejects a missing id and an upload owned by another supplier without deleting files', async () => {
    const missing = await DELETE(request({}), undefined);
    expect(missing.status).toBe(400);
    expect(await missing.json()).toEqual({ error: 'Missing uploadId' });
    expect(db.supplierUpload.findFirst).not.toHaveBeenCalled();

    const notFound = await DELETE(request({ uploadId: 'other-upload' }), undefined);
    expect(notFound.status).toBe(404);
    expect(await notFound.json()).toEqual({ error: 'Upload not found' });
    expect(db.supplierUpload.findFirst).toHaveBeenCalledWith({
      where: { id: 'other-upload', supplierId: 'sup-1' },
    });
    expect(unlink).not.toHaveBeenCalled();
    expect(db.supplierUpload.deleteMany).not.toHaveBeenCalled();
  });

  it('removes the stored file and the supplier-scoped upload record', async () => {
    db.supplierUpload.findFirst.mockResolvedValue({
      id: 'upload-1',
      supplierId: 'sup-1',
      path: '/uploads/supplier/menu.jpg',
    });

    const response = await DELETE(request({ uploadId: 'upload-1' }), undefined);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ success: true });
    expect(unlink).toHaveBeenCalledWith(
      path.join(process.cwd(), 'public', 'uploads', 'supplier', 'menu.jpg'),
    );
    expect(db.supplierUpload.deleteMany).toHaveBeenCalledWith({
      where: { id: 'upload-1', supplierId: 'sup-1' },
    });
  });
});
