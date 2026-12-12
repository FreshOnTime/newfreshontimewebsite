import type { NextRequest } from 'next/server';
import { GET } from '@/app/api/blogs/[slug]/route';
import prisma from '@/lib/prisma';

jest.mock('@/lib/prisma', () => ({
  __esModule: true,
  default: { blog: { findFirst: jest.fn(), update: jest.fn() } },
}));
jest.mock('@/lib/journalService', () => ({
  publishedJournalWhere: { supplierId: null, isDeleted: false, published: true },
}));

const db = prisma as unknown as { blog: { findFirst: jest.Mock; update: jest.Mock } };
const context = { params: Promise.resolve({ slug: 'market-notes' }) };
const request = () => new Request('https://freshpick.lk/api/blogs/market-notes') as unknown as NextRequest;
const record = {
  id: 'blog-1',
  slug: 'market-notes',
  title: 'Market notes',
  excerpt: 'Ideas for everyday cooking.',
  content: '<p>Long form article.</p>',
  category: null,
  published: true,
  views: 3,
  publishedAt: new Date('2026-10-01T12:00:00.000Z'),
  author: { id: 'author-1', firstName: 'Ama', lastName: 'Perera', email: 'ama@example.com' },
};

describe('GET /api/blogs/[slug]', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    db.blog.update.mockResolvedValue({ ...record, views: 4 });
  });

  it('returns only published, non-deleted journal entries and counts the view', async () => {
    db.blog.findFirst.mockResolvedValue(record);

    const response = await GET(request(), context);

    expect(response.status).toBe(200);
    expect(db.blog.findFirst).toHaveBeenCalledWith(expect.objectContaining({
      where: { slug: 'market-notes', supplierId: null, isDeleted: false, published: true },
    }));
    expect(db.blog.update).toHaveBeenCalledWith({
      where: { id: 'blog-1' },
      data: { views: { increment: 1 } },
    });
    expect(await response.json()).toMatchObject({
      blog: {
        _id: 'blog-1',
        slug: 'market-notes',
        author: { _id: 'author-1', firstName: 'Ama' },
      },
    });
  });

  it('returns 404 without counting a view for drafts, deleted, or unknown slugs', async () => {
    db.blog.findFirst.mockResolvedValue(null);

    const response = await GET(request(), context);

    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({ error: 'Blog not found' });
    expect(db.blog.update).not.toHaveBeenCalled();
  });

  it('returns 500 when the lookup fails', async () => {
    db.blog.findFirst.mockRejectedValue(new Error('database unavailable'));

    const response = await GET(request(), context);

    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ error: 'Failed to fetch blog' });
  });
});
