import type { NextRequest } from 'next/server';
import { GET } from '@/app/api/admin/supplier-uploads/[id]/download/route';
import prisma from '@/lib/prisma';

jest.mock('@/lib/middleware/adminAuth', () => ({ requireAdmin: (handler: unknown) => handler }));
jest.mock('@/lib/prisma', () => ({
  __esModule: true,
  default: { supplierUpload: { findUnique: jest.fn() } },
}));

const db = prisma as unknown as { supplierUpload: { findUnique: jest.Mock } };
const request = { url: 'https://freshpick.lk/api/admin/supplier-uploads/u1/download' } as unknown as NextRequest;
const ctx = { params: Promise.resolve({ id: 'u1' }) };

beforeEach(() => jest.clearAllMocks());

describe('Admin supplier upload download', () => {
  it('returns 404 when the upload does not exist', async () => {
    db.supplierUpload.findUnique.mockResolvedValue(null);
    const response = await GET(request, ctx);
    expect(response.status).toBe(404);
    expect((await response.json()).error).toBe('Upload not found');
  });

  it('returns 404 when no stored file is available', async () => {
    db.supplierUpload.findUnique.mockResolvedValue({
      originalName: 'prices.xlsx', filename: 'stored.xlsx', mimeType: 'application/vnd.ms-excel',
      path: null, fileData: null,
    });
    const response = await GET(request, ctx);
    expect(response.status).toBe(404);
    expect((await response.json()).error).toBe('Original upload file is unavailable');
  });

  it('serves base64 file data with a safe attachment name', async () => {
    db.supplierUpload.findUnique.mockResolvedValue({
      originalName: 'Invoice 2026.xlsx', filename: 'stored.xlsx',
      mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      path: null, fileData: Buffer.from('hello').toString('base64'),
    });
    const response = await GET(request, ctx);
    expect(response.status).toBe(200);
    expect(response.headers.get('Content-Type')).toBe('application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    expect(response.headers.get('Content-Length')).toBe('5');
    expect(response.headers.get('Content-Disposition')).toBe(
      'attachment; filename="Invoice_2026.xlsx"; filename*=UTF-8\'\'Invoice%202026.xlsx',
    );
    expect(await response.text()).toBe('hello');
  });
});
