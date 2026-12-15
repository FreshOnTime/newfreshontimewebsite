import type { NextRequest } from 'next/server';
import { GET } from '@/app/api/users/exists/[userId]/route';
import prisma from '@/lib/prisma';

jest.mock('@/lib/prisma', () => ({
  __esModule: true,
  default: { user: { findFirst: jest.fn() } },
}));

const db = prisma as unknown as { user: { findFirst: jest.Mock } };
const context = (userId: string) => ({ params: Promise.resolve({ userId }) });

beforeEach(() => {
  jest.clearAllMocks();
});

describe('GET user existence', () => {
  it('requires a user identifier', async () => {
    const response = await GET({} as NextRequest, context(''));
    expect(response.status).toBe(404);
    expect(await response.json()).toMatchObject({
      success: false,
      message: 'User ID is required',
    });
    expect(db.user.findFirst).not.toHaveBeenCalled();
  });

  it('looks up either the account id or phone number and reports misses', async () => {
    db.user.findFirst.mockResolvedValue(null);
    const log = jest.spyOn(console, 'error').mockImplementation(() => undefined);
    try {
      const response = await GET({} as NextRequest, context('0771234567'));
      expect(response.status).toBe(404);
      expect(await response.json()).toMatchObject({
        success: false,
        message: 'User does not exist',
      });
      expect(db.user.findFirst).toHaveBeenCalledWith({
        where: { OR: [{ id: '0771234567' }, { phoneNumber: '0771234567' }] },
      });
    } finally {
      log.mockRestore();
    }
  });

  it('returns the existing user with both id aliases', async () => {
    db.user.findFirst.mockResolvedValue({
      id: 'user-1',
      email: 'customer@example.com',
      phoneNumber: '0771234567',
      role: 'customer',
    });

    const response = await GET({} as NextRequest, context('user-1'));
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      success: true,
      message: 'User exists',
      data: {
        id: 'user-1',
        _id: 'user-1',
        userId: 'user-1',
        email: 'customer@example.com',
      },
    });
  });

  it('returns a generic 500 rather than exposing the lookup error', async () => {
    const log = jest.spyOn(console, 'error').mockImplementation(() => undefined);
    try {
      db.user.findFirst.mockRejectedValue(new Error('database unavailable'));
      const response = await GET({} as NextRequest, context('user-1'));
      expect(response.status).toBe(500);
      const body = await response.json();
      expect(body).toMatchObject({
        success: false,
        message: 'Internal server error while checking user existence',
      });
      expect(JSON.stringify(body)).not.toContain('database unavailable');
    } finally {
      log.mockRestore();
    }
  });
});
