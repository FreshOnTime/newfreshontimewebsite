import type { NextRequest } from 'next/server';
import { GET } from '@/app/api/suppliers/application-status/route';
import prisma from '@/lib/prisma';

jest.mock('@/lib/auth', () => ({ requireAuth: (handler: unknown) => handler }));
jest.mock('@/lib/prisma', () => ({
  __esModule: true,
  default: { user: { findUnique: jest.fn() } },
}));

const db = prisma as unknown as { user: { findUnique: jest.Mock } };
const request = () => ({
  user: { userId: 'supplier-user', role: 'supplier' },
  headers: new Headers(),
}) as unknown as NextRequest;

beforeEach(() => {
  jest.clearAllMocks();
});

describe('GET supplier application status', () => {
  it('rejects missing and banned accounts', async () => {
    db.user.findUnique.mockResolvedValueOnce(null);
    const missing = await GET(request());
    expect(missing.status).toBe(401);
    expect(await missing.json()).toEqual({ error: 'Sign in again.' });

    db.user.findUnique.mockResolvedValueOnce({ role: 'supplier', isBanned: true });
    const banned = await GET(request());
    expect(banned.status).toBe(401);
  });

  it('rejects customer accounts without supplier access', async () => {
    db.user.findUnique.mockResolvedValue({
      role: 'customer',
      isBanned: false,
      supplier: null,
    });
    const response = await GET(request());
    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ error: 'Business account required.' });
  });

  it('maps each application state without exposing unpublished businesses', async () => {
    const cases = [
      [{ supplier: null }, 'not_submitted'],
      [{ supplier: { applicationStatus: 'pending' } }, 'pending'],
      [{ supplier: { applicationStatus: 'rejected' } }, 'rejected'],
      [{ supplier: { applicationStatus: 'approved', status: 'inactive' } }, 'inactive'],
    ] as const;

    for (const [row, expected] of cases) {
      db.user.findUnique.mockResolvedValueOnce({ role: 'supplier', isBanned: false, ...row });
      const response = await GET(request());
      expect(response.status).toBe(200);
      expect(await response.json()).toMatchObject({ state: expected });
    }
  });

  it('publishes only an approved, active account with a complete maker identity', async () => {
    const active = {
      name: 'Maker Kitchen',
      status: 'active',
      applicationStatus: 'approved',
      makerPublished: true,
      makerHandle: 'maker-kitchen',
    };
    db.user.findUnique.mockResolvedValueOnce({ role: 'supplier', isBanned: false, supplier: active });
    const published = await GET(request());
    expect(published.status).toBe(200);
    expect(published.headers.get('Cache-Control')).toBe('private, no-store');
    expect(await published.json()).toEqual({
      state: 'approved',
      name: 'Maker Kitchen',
      published: true,
    });

    db.user.findUnique.mockResolvedValueOnce({
      role: 'supplier',
      isBanned: false,
      supplier: { ...active, makerHandle: null },
    });
    const incomplete = await GET(request());
    expect(await incomplete.json()).toMatchObject({ state: 'approved', published: false });
  });
});
