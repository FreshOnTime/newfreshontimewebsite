import type { NextRequest } from 'next/server';
import { POST } from '@/app/api/admin/customers/sync/route';
import prisma from '@/lib/prisma';

jest.mock('@/lib/middleware/adminAuth', () => ({ requireAdminSimple: (handler: unknown) => handler }));
jest.mock('@/lib/prisma', () => ({
  __esModule: true,
  default: { user: { count: jest.fn() } },
}));

const db = prisma as unknown as { user: { count: jest.Mock } };
const request = { url: 'https://freshpick.lk/api/admin/customers/sync' } as unknown as NextRequest;

beforeEach(() => jest.clearAllMocks());

describe('Admin customer sync route', () => {
  it('reports customer users without writing anything', async () => {
    db.user.count.mockResolvedValue(42);
    const response = await POST(request);
    expect(response.status).toBe(200);
    expect(db.user.count).toHaveBeenCalledWith({ where: { role: 'customer' } });
    expect(await response.json()).toEqual({
      success: true,
      message: 'Customers are unified with the users table; no sync needed.',
      scanned: 42,
      created: 0,
      updated: 0,
      skipped: 0,
    });
  });

  it('returns 500 when the customer count fails', async () => {
    db.user.count.mockRejectedValue(new Error('database down'));
    const response = await POST(request);
    expect(response.status).toBe(500);
    expect((await response.json()).error).toBe('Failed to sync customers');
  });
});
