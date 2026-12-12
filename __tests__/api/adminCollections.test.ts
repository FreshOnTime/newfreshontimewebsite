import type { NextRequest } from 'next/server';
import { GET, POST } from '@/app/api/admin/collections/route';
import prisma from '@/lib/prisma';

jest.mock('@/lib/middleware/adminAuth', () => ({ requireAdminSimple: (handler: unknown) => handler }));
jest.mock('@/lib/prisma', () => ({
  __esModule: true,
  default: {
    blog: { findMany: jest.fn(), count: jest.fn(), findUnique: jest.fn(), create: jest.fn() },
    auditLog: { create: jest.fn() },
  },
}));

const db = prisma as unknown as {
  blog: { findMany: jest.Mock; count: jest.Mock; findUnique: jest.Mock; create: jest.Mock };
  auditLog: { create: jest.Mock };
};
const content = JSON.stringify({ version: 1, eyebrow: 'FreshPick edit', productIds: ['p1'] });
const collection = {
  id: 'col-1', title: 'Harbour Harvest', slug: 'harbour-harvest', excerpt: 'A table of the coast’s best produce.',
  content, featuredImage: null, tags: [], published: false, publishedAt: null,
  authorName: 'Ada Lovelace', metaTitle: null, metaDescription: null, metaKeywords: [],
  createdAt: new Date('2026-10-01T00:00:00.000Z'), updatedAt: new Date('2026-10-01T00:00:00.000Z'),
};
const validInput = {
  title: 'Harbour Harvest',
  excerpt: 'A table of the coast’s best produce.',
  content: { productIds: ['p1'] },
};
const request = (query = '', body: unknown = {}) => ({
  url: `https://freshpick.lk/api/admin/collections${query}`,
  nextUrl: { searchParams: new URLSearchParams(query.replace(/^\?/, '')) },
  headers: new Headers(),
  json: async () => body,
  user: { userId: 'admin-1', firstName: 'Ada', lastName: 'Lovelace', email: 'ada@example.com' },
}) as unknown as NextRequest;

beforeEach(() => {
  jest.clearAllMocks();
  db.blog.findMany.mockResolvedValue([collection]);
  db.blog.count.mockResolvedValue(31);
  db.blog.findUnique.mockResolvedValue(null);
  db.blog.create.mockResolvedValue(collection);
  db.auditLog.create.mockResolvedValue({});
});

describe('Admin collections collection route', () => {
  it('filters and paginates the collection list', async () => {
    const response = await GET(request('?page=2&limit=10&search=harvest'));
    expect(response.status).toBe(200);
    expect(db.blog.findMany).toHaveBeenCalledWith({
      where: {
        category: 'collection',
        isDeleted: false,
        OR: [
          { title: { contains: 'harvest', mode: 'insensitive' } },
          { excerpt: { contains: 'harvest', mode: 'insensitive' } },
        ],
      },
      orderBy: { updatedAt: 'desc' },
      skip: 10,
      take: 10,
    });
    const body = await response.json();
    expect(body.pagination).toEqual({ page: 2, limit: 10, total: 31, pages: 4 });
    expect(body.collections[0]).toMatchObject({ _id: 'col-1', title: 'Harbour Harvest' });
  });

  it('rejects an invalid collection payload', async () => {
    const response = await POST(request('', { title: 'Hi', excerpt: 'short', content: { productIds: [] } }));
    expect(response.status).toBe(400);
    expect(db.blog.create).not.toHaveBeenCalled();
  });

  it('rejects a duplicate slug', async () => {
    db.blog.findUnique.mockResolvedValue(collection);
    const response = await POST(request('', validInput));
    expect(response.status).toBe(409);
    expect((await response.json()).error).toBe('This slug is already in use');
    expect(db.blog.create).not.toHaveBeenCalled();
  });

  it('creates a collection and writes an audit row', async () => {
    const response = await POST(request('', validInput));
    expect(response.status).toBe(201);
    expect(db.blog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        title: 'Harbour Harvest',
        slug: 'harbour-harvest',
        category: 'collection',
        authorId: 'admin-1',
        authorName: 'Ada Lovelace',
      }),
    });
    expect((await response.json()).collection).toMatchObject({ _id: 'col-1' });
    expect(db.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        userId: 'admin-1', action: 'create', resourceType: 'collection', resourceId: 'col-1',
      }),
    });
  });
});
