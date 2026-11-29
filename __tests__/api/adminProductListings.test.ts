import { NextRequest } from 'next/server';
import { sign } from 'jsonwebtoken';
import { GET, PATCH } from '@/app/api/admin/product-listings/route';
import { GET as getUsers } from '@/app/api/admin/users/route';
import { publicMakerWhere } from '@/lib/makers';
import prisma from '@/lib/prisma';

jest.mock('next/server', () => jest.requireActual('next/server'));
jest.mock('@/lib/prisma', () => ({ __esModule: true, default: {
  user: { findUnique: jest.fn(), findMany: jest.fn(), count: jest.fn() },
  makerItem: { findMany: jest.fn(), count: jest.fn(), findUnique: jest.fn(), updateMany: jest.fn() },
  auditLog: { create: jest.fn() },
  $transaction: jest.fn(),
} }));

const now = new Date('2026-11-28T12:15:00.000Z');
const supplier = {
  id: 'supplier-1', name: 'Colombo Bakery', makerHandle: 'colombo-bakery',
  makerPublished: true, makerWhatsApp: '+94771234567', status: 'active', applicationStatus: 'approved',
};

function request(path = '/api/admin/product-listings', body?: object) {
  const token = sign({ userId: 'admin-1', type: 'access', role: 'admin' }, process.env.JWT_SECRET!);
  return new NextRequest(`https://freshpick.lk${path}`, {
    headers: { cookie: `accessToken=${token}`, host: 'freshpick.lk', origin: 'https://freshpick.lk' },
    ...(body ? { method: 'PATCH', body: JSON.stringify(body) } : {}),
  });
}

function unpublish(updatedAt = now) {
  return PATCH(request(undefined, { id: 'item-1', updatedAt: updatedAt.toISOString() }));
}

beforeEach(() => {
  jest.resetAllMocks();
  jest.mocked(prisma.user.findUnique).mockResolvedValue({ id: 'admin-1', role: 'admin', isBanned: false } as never);
  jest.mocked(prisma.makerItem.findMany).mockResolvedValue([]);
  jest.mocked(prisma.makerItem.count).mockResolvedValue(0);
  (prisma.$transaction as jest.Mock).mockImplementation(callback => callback(prisma));
  jest.mocked(prisma.makerItem.findUnique).mockResolvedValue({ published: true, moderationBlocked:false, updatedAt: now } as never);
  jest.mocked(prisma.makerItem.updateMany).mockResolvedValue({ count: 1 });
});

it('refuses customer reads and writes even if the session token claims admin', async () => {
  jest.mocked(prisma.user.findUnique).mockResolvedValue({ id: 'admin-1', role: 'customer', secondaryRoles: [] } as never);

  expect((await GET(request())).status).toBe(403);
  expect((await unpublish()).status).toBe(403);
  expect(prisma.makerItem.findMany).not.toHaveBeenCalled();
  expect(prisma.$transaction).not.toHaveBeenCalled();
});

it('returns owner-submitted listings with prices and actual visibility to secondary admins', async () => {
  jest.mocked(prisma.user.findUnique).mockResolvedValue({ id: 'admin-1', role: 'supplier', secondaryRoles: ['admin'] } as never);
  const item = { id: 'item-1', name: 'Birthday cake', slug: 'cake', published: true, updatedAt: now, price: 2500, supplier };
  jest.mocked(prisma.makerItem.findMany).mockResolvedValue([
    item,
    { ...item, id: 'item-2', supplier: { ...supplier, makerPublished: false } },
    { ...item, id: 'item-3', published: false },
  ] as never);
  jest.mocked(prisma.makerItem.count).mockResolvedValue(3);

  const response = await GET(request());
  const data = await response.json();

  expect(response.headers.get('Cache-Control')).toBe('private, no-store');
  expect(data.pagination).toEqual({ total: 3, pages: 1 });
  expect(data.items).toEqual([
    expect.objectContaining({ price: '2500', visibility: 'public', publicUrl: '/makers/colombo-bakery/items/cake' }),
    expect.objectContaining({ visibility: 'private', publicUrl: null }),
    expect.objectContaining({ visibility: 'unpublished', publicUrl: null }),
  ]);
  expect(data.items[0].business).toEqual({ id: 'supplier-1', name: 'Colombo Bakery' });
});

it('applies the same search, owner, and visibility filters to listing rows and counts', async () => {
  const response = await GET(request('/api/admin/product-listings?page=2&search=cake&business=supplier-1&visibility=public'));
  const where = {
    supplierId: 'supplier-1', published: true, supplier: publicMakerWhere,
    OR: [
      { name: { contains: 'cake', mode: 'insensitive' } },
      { supplier: { name: { contains: 'cake', mode: 'insensitive' } } },
    ],
  };

  expect(response.status).toBe(200);
  expect(prisma.makerItem.findMany).toHaveBeenCalledWith(expect.objectContaining({ where, skip: 20, take: 20 }));
  expect(prisma.makerItem.count).toHaveBeenCalledWith({ where });
  expect((await GET(request('/api/admin/product-listings?page=-1'))).status).toBe(400);
});

it('unpublishes the reviewed version and writes an audit entry in the transaction', async () => {
  expect((await unpublish()).status).toBe(200);
  expect(prisma.makerItem.updateMany).toHaveBeenCalledWith({
    where: { id: 'item-1', updatedAt: now }, data: { published: false, moderationBlocked:true },
  });
  expect(prisma.auditLog.create).toHaveBeenCalledWith({ data: {
    userId: 'admin-1', action: 'restrict', resourceType: 'maker_item', resourceId: 'item-1',
    before: { published: true, moderationBlocked:false }, after: { published: false, moderationBlocked:true },
  } });
});

it('leaves newer edits untouched when an admin confirms a stale listing', async () => {
  expect((await unpublish(new Date('2026-11-27T12:15:00.000Z'))).status).toBe(409);
  expect(prisma.makerItem.updateMany).not.toHaveBeenCalled();
  expect(prisma.auditLog.create).not.toHaveBeenCalled();
});

it('handles an already-unpublished listing without duplicating audit entries', async () => {
  jest.mocked(prisma.makerItem.findUnique).mockResolvedValue({ published: false, moderationBlocked:true, updatedAt: now } as never);
  expect((await unpublish()).status).toBe(200);
  expect(prisma.makerItem.updateMany).not.toHaveBeenCalled();
  expect(prisma.auditLog.create).not.toHaveBeenCalled();
});

it('matches primary and secondary account roles without losing the user search filter', async () => {
  jest.mocked(prisma.user.findMany).mockResolvedValue([]);
  jest.mocked(prisma.user.count).mockResolvedValue(0);

  expect((await getUsers(request('/api/admin/users?search=Colombo&role=admin'))).status).toBe(200);
  expect(prisma.user.findMany).toHaveBeenCalledWith(expect.objectContaining({
    where: {
      OR: expect.arrayContaining([{ email: { contains: 'Colombo', mode: 'insensitive' } }]),
      AND: { OR: [{ role: 'admin' }, { secondaryRoles: { has: 'admin' } }] },
    },
  }));
});

it('searches first and last name fields when an admin enters a full name', async () => {
  jest.mocked(prisma.user.findMany).mockResolvedValue([]);
  jest.mocked(prisma.user.count).mockResolvedValue(0);

  expect((await getUsers(request('/api/admin/users?search=Test%20Customer'))).status).toBe(200);
  expect(prisma.user.findMany).toHaveBeenCalledWith(expect.objectContaining({
    where: {
      OR: expect.arrayContaining([{ AND: [
        { OR: expect.arrayContaining([{ firstName: { contains: 'Test', mode: 'insensitive' } }]) },
        { OR: expect.arrayContaining([{ lastName: { contains: 'Customer', mode: 'insensitive' } }]) },
      ] }]),
    },
  }));
});
