import type { NextRequest } from 'next/server';
import { GET, PUT } from '@/app/api/admin/categories/[id]/route';
import { logAuditAction } from '@/lib/middleware/adminAuth';
import prisma from '@/lib/prisma';

jest.mock('@/lib/middleware/adminAuth', () => ({
  requireAdmin: (handler: unknown) => handler,
  logAuditAction: jest.fn(),
}));
jest.mock('@/lib/prisma', () => ({
  __esModule: true,
  default: { category: { findUnique: jest.fn(), update: jest.fn() } },
}));

const db = prisma as unknown as { category: { findUnique: jest.Mock; update: jest.Mock } };
const category = {
  id: 'c1', name: 'Greens', slug: 'greens', description: null, parentCategoryId: null,
  imageUrl: null, isActive: true, sortOrder: 0,
  createdAt: new Date('2026-10-01T00:00:00.000Z'), updatedAt: new Date('2026-10-01T00:00:00.000Z'),
};
const request = (body: unknown) => ({
  url: 'https://freshpick.lk/api/admin/categories/c1',
  json: async () => body,
  user: { userId: 'admin-1' },
}) as unknown as NextRequest;
const ctx = { params: Promise.resolve({ id: 'c1' }) };

beforeEach(() => {
  jest.clearAllMocks();
  db.category.findUnique.mockResolvedValue(category);
  db.category.update.mockImplementation(async ({ data }: { data: Record<string, unknown> }) => ({ ...category, ...data }));
});

describe('Admin category detail route', () => {
  it('returns 404 when the category does not exist', async () => {
    db.category.findUnique.mockResolvedValue(null);
    const response = await GET(request({}), ctx);
    expect(response.status).toBe(404);
    expect((await response.json()).error).toBe('Category not found');
  });

  it('rejects an image URL outside the allowed origins', async () => {
    const response = await PUT(request({ imageUrl: 'ftp://cdn.example.com/greens.png' }), ctx);
    expect(response.status).toBe(400);
    expect((await response.json()).error).toBe('Invalid input');
    expect(db.category.findUnique).not.toHaveBeenCalled();
  });

  it('rejects a slug owned by another category', async () => {
    db.category.findUnique
      .mockResolvedValueOnce(category)
      .mockResolvedValueOnce({ ...category, id: 'c2' });
    const response = await PUT(request({ slug: 'Fresh Produce' }), ctx);
    expect(response.status).toBe(400);
    expect((await response.json()).error).toBe('Category slug exists');
    expect(db.category.update).not.toHaveBeenCalled();
  });

  it('derives a slug from the name and audits the update', async () => {
    db.category.findUnique
      .mockResolvedValueOnce(category)
      .mockResolvedValueOnce(null);
    const response = await PUT(request({ name: 'Leafy Greens' }), ctx);
    expect(response.status).toBe(200);
    expect(db.category.update).toHaveBeenCalledWith({
      where: { id: 'c1' },
      data: { name: 'Leafy Greens', slug: 'leafy-greens' },
    });
    expect((await response.json()).category).toMatchObject({ _id: 'c1', name: 'Leafy Greens', slug: 'leafy-greens' });
    expect(logAuditAction).toHaveBeenCalledWith(
      'admin-1', 'update', 'category', 'c1', expect.any(Object), expect.any(Object), expect.anything(),
    );
  });
});
