import type { NextRequest } from 'next/server';
import { GET, PATCH } from '@/app/api/admin/collections/[id]/route';
import prisma from '@/lib/prisma';

jest.mock('@/lib/middleware/adminAuth', () => ({ requireAdmin: (handler: unknown) => handler }));
jest.mock('@/lib/prisma', () => ({
  __esModule: true,
  default: {
    blog: { findFirst: jest.fn(), update: jest.fn() },
    auditLog: { create: jest.fn() },
  },
}));

const db = prisma as unknown as {
  blog: { findFirst: jest.Mock; update: jest.Mock };
  auditLog: { create: jest.Mock };
};
const content = JSON.stringify({ version: 1, eyebrow: 'FreshPick edit', productIds: ['p1'] });
const collection = {
  id: 'col-1', title: 'Summer Table', slug: 'summer-table', excerpt: 'A bright seasonal table.',
  content, featuredImage: null, tags: [], published: false, publishedAt: null,
  authorName: 'Ada Lovelace', metaTitle: null, metaDescription: null, metaKeywords: [],
  createdAt: new Date('2026-10-01T00:00:00.000Z'), updatedAt: new Date('2026-10-01T00:00:00.000Z'),
};
const request = (body: unknown) => ({
  url: 'https://freshpick.lk/api/admin/collections/col-1',
  headers: new Headers(),
  json: async () => body,
  user: { userId: 'admin-1' },
}) as unknown as NextRequest;
const ctx = { params: Promise.resolve({ id: 'col-1' }) };

beforeEach(() => {
  jest.clearAllMocks();
  db.blog.findFirst.mockResolvedValue(collection);
  db.blog.update.mockImplementation(async ({ data }: { data: Record<string, unknown> }) => ({ ...collection, ...data }));
  db.auditLog.create.mockResolvedValue({});
});

describe('Admin collection detail route', () => {
  it('returns 404 when the collection does not exist', async () => {
    db.blog.findFirst.mockResolvedValue(null);
    const response = await GET(request({}), ctx);
    expect(response.status).toBe(404);
    expect((await response.json()).error).toBe('Collection not found');
  });

  it('returns 404 for a patch to a missing collection', async () => {
    db.blog.findFirst.mockResolvedValue(null);
    const response = await PATCH(request({ title: 'Coastal Harvest' }), ctx);
    expect(response.status).toBe(404);
    expect(db.blog.update).not.toHaveBeenCalled();
  });

  it('rejects a slug already in use by another collection', async () => {
    db.blog.findFirst
      .mockResolvedValueOnce(collection)
      .mockResolvedValueOnce({ id: 'col-2' });
    const response = await PATCH(request({ slug: 'Coastal Harvest' }), ctx);
    expect(response.status).toBe(409);
    expect((await response.json()).error).toBe('This slug is already in use');
    expect(db.blog.update).not.toHaveBeenCalled();
  });

  it('updates the collection and writes an audit row', async () => {
    const response = await PATCH(request({ title: 'Coastal Harvest' }), ctx);
    expect(response.status).toBe(200);
    expect(db.blog.update).toHaveBeenCalledWith({ where: { id: 'col-1' }, data: { title: 'Coastal Harvest' } });
    expect((await response.json()).collection).toMatchObject({ _id: 'col-1', title: 'Coastal Harvest' });
    expect(db.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        userId: 'admin-1',
        action: 'update',
        resourceType: 'collection',
        resourceId: 'col-1',
      }),
    });
  });
});
