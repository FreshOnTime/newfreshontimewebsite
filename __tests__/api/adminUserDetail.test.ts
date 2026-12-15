import type { NextRequest } from 'next/server';
import { GET, PATCH } from '@/app/api/admin/users/[id]/route';
import { logAuditAction } from '@/lib/middleware/adminAuth';
import prisma from '@/lib/prisma';

jest.mock('@/lib/middleware/adminAuth', () => ({
  requireAdmin: (handler: unknown) => handler,
  logAuditAction: jest.fn(),
}));
jest.mock('@/lib/prisma', () => ({
  __esModule: true,
  default: { user: { findUnique: jest.fn(), findFirst: jest.fn(), update: jest.fn() } },
}));

const db = prisma as unknown as {
  user: { findUnique: jest.Mock; findFirst: jest.Mock; update: jest.Mock };
};
const user = {
  id: 'u1', firstName: 'Nimal', lastName: 'Perera', email: 'old@example.com', phoneNumber: '0771234567',
  role: 'customer', secondaryRoles: [], isBanned: false, isEmailVerified: true, isPhoneVerified: true,
  giftCardBalance: '150.00', supplierId: null,
  createdAt: new Date('2026-10-01T00:00:00.000Z'), updatedAt: new Date('2026-10-01T00:00:00.000Z'),
};
const request = (body: unknown) => ({
  url: 'https://freshpick.lk/api/admin/users/u1',
  json: async () => body,
  user: { userId: 'admin-1' },
}) as unknown as NextRequest;
const ctx = { params: Promise.resolve({ id: 'u1' }) };

beforeEach(() => {
  jest.clearAllMocks();
  db.user.findUnique.mockResolvedValue(user);
  db.user.findFirst.mockResolvedValue(null);
  db.user.update.mockImplementation(async ({ data }: { data: Record<string, unknown> }) => ({
    ...user,
    ...Object.fromEntries(Object.entries(data).filter(([, value]) => value !== undefined)),
  }));
});

describe('Admin user detail route', () => {
  it('returns 404 when the user does not exist', async () => {
    db.user.findUnique.mockResolvedValue(null);
    const response = await GET(request({}), ctx);
    expect(response.status).toBe(404);
    expect((await response.json()).error).toBe('User not found');
  });

  it('rejects an unknown role', async () => {
    const response = await PATCH(request({ role: 'superadmin' }), ctx);
    expect(response.status).toBe(400);
    expect((await response.json()).error).toBe('Invalid input');
    expect(db.user.findUnique).not.toHaveBeenCalled();
  });

  it('rejects an email address already in use', async () => {
    db.user.findFirst.mockResolvedValue({ id: 'u2' });
    const response = await PATCH(request({ email: 'taken@example.com' }), ctx);
    expect(response.status).toBe(409);
    expect((await response.json()).error).toBe('Email already in use');
    expect(db.user.update).not.toHaveBeenCalled();
  });

  it('updates the profile and audits the change', async () => {
    const response = await PATCH(request({ firstName: 'Nimali' }), ctx);
    expect(response.status).toBe(200);
    expect(db.user.update).toHaveBeenCalledWith(expect.objectContaining({
      where: { id: 'u1' },
      data: expect.objectContaining({ firstName: 'Nimali' }),
    }));
    expect((await response.json()).user).toMatchObject({ _id: 'u1', firstName: 'Nimali', giftCardBalance: 150 });
    expect(logAuditAction).toHaveBeenCalledWith(
      'admin-1', 'update', 'user', 'u1', expect.any(Object), expect.any(Object), expect.anything(),
    );
  });
});
