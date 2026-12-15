import type { NextRequest, NextResponse } from 'next/server';
import {
  withAuth,
  requireRoles,
  optionalAuth,
  type AuthenticatedRequest,
} from '@/lib/middleware/authNew';
import { verifyToken, type TokenPayload } from '@/lib/jwt';
import prisma from '@/lib/prisma';

jest.mock('@/lib/jwt', () => ({ verifyToken: jest.fn() }));
jest.mock('@/lib/prisma', () => ({
  __esModule: true,
  default: { user: { findUnique: jest.fn() } },
}));

const verify = verifyToken as jest.MockedFunction<typeof verifyToken>;
const db = prisma as unknown as { user: { findUnique: jest.Mock } };

const payload = (overrides: Partial<TokenPayload> = {}): TokenPayload => ({
  userId: 'user-1',
  role: 'customer',
  type: 'access',
  ...overrides,
});

function makeRequest(token?: string): NextRequest {
  const cookies = {
    get: jest.fn((name: string) =>
      name === 'accessToken' && token !== undefined ? { value: token } : undefined
    ),
  };
  return { cookies } as unknown as NextRequest;
}

const fakeResponse = { status: 204, json: async () => ({}) } as unknown as NextResponse;

function makeHandler() {
  return jest.fn(async (..._args: unknown[]) => fakeResponse);
}

async function bodyOf(response: NextResponse) {
  return (await response.json()) as { error?: string };
}

beforeEach(() => {
  jest.clearAllMocks();
  verify.mockReturnValue(payload());
  db.user.findUnique.mockResolvedValue({
    id: 'db-user-1',
    role: 'customer',
    secondaryRoles: [],
    isBanned: false,
  });
});

describe('withAuth request guards', () => {
  it('rejects a request without an access token cookie', async () => {
    const handler = makeHandler();
    const response = await withAuth(handler)(makeRequest());

    expect(response.status).toBe(401);
    expect(await bodyOf(response)).toEqual({ error: 'Access token required' });
    expect(handler).not.toHaveBeenCalled();
    expect(verify).not.toHaveBeenCalled();
  });

  it('rejects an invalid or expired access token', async () => {
    verify.mockImplementation(() => {
      throw new Error('jwt expired');
    });
    const handler = makeHandler();
    const response = await withAuth(handler)(makeRequest('expired-token'));

    expect(response.status).toBe(401);
    expect(await bodyOf(response)).toEqual({ error: 'Invalid or expired token' });
    expect(handler).not.toHaveBeenCalled();
  });

  it('rejects a refresh token presented as an access token', async () => {
    verify.mockReturnValue(payload({ type: 'refresh' }));
    const handler = makeHandler();
    const response = await withAuth(handler)(makeRequest('refresh-token'));

    expect(response.status).toBe(401);
    expect(await bodyOf(response)).toEqual({ error: 'Invalid or expired token' });
    expect(handler).not.toHaveBeenCalled();
    expect(db.user.findUnique).not.toHaveBeenCalled();
  });

  it('rejects a token whose user no longer exists', async () => {
    db.user.findUnique.mockResolvedValue(null);
    const handler = makeHandler();
    const response = await withAuth(handler)(makeRequest('valid-token'));

    expect(response.status).toBe(401);
    expect(await bodyOf(response)).toEqual({ error: 'User not found or banned' });
    expect(db.user.findUnique).toHaveBeenCalledWith({ where: { id: 'user-1' } });
    expect(handler).not.toHaveBeenCalled();
  });

  it('rejects a banned user', async () => {
    db.user.findUnique.mockResolvedValue({ id: 'db-user-1', role: 'customer', isBanned: true });
    const handler = makeHandler();
    const response = await withAuth(handler)(makeRequest('valid-token'));

    expect(response.status).toBe(401);
    expect(await bodyOf(response)).toEqual({ error: 'User not found or banned' });
    expect(handler).not.toHaveBeenCalled();
  });

  it('attaches the payload and database id without overriding the token role', async () => {
    db.user.findUnique.mockResolvedValue({ id: 'db-user-1', role: 'admin', isBanned: false });
    const request = makeRequest('valid-token');
    const handler = makeHandler();
    const context = { params: Promise.resolve({ id: 'order-1' }) };

    const response = await withAuth(handler)(request, context);

    expect(response.status).toBe(204);
    expect(handler).toHaveBeenCalledTimes(1);
    expect(handler.mock.calls[0][0]).toBe(request);
    expect(handler.mock.calls[0][1]).toBe(context);
    expect((request as AuthenticatedRequest).user).toEqual({
      ...payload(),
      _id: 'db-user-1',
    });
  });

  it('allows a primary role listed in requiredRoles', async () => {
    verify.mockReturnValue(payload({ role: 'admin' }));
    db.user.findUnique.mockResolvedValue({ id: 'db-user-1', role: 'admin', isBanned: false });
    const handler = makeHandler();

    const response = await withAuth(handler, { requiredRoles: ['admin', 'inventory_manager'] })(
      makeRequest('valid-token')
    );

    expect(response.status).toBe(204);
    expect(handler).toHaveBeenCalledTimes(1);
  });

  it('allows a secondary role listed in requiredRoles', async () => {
    db.user.findUnique.mockResolvedValue({
      id: 'db-user-1',
      role: 'customer',
      secondaryRoles: ['inventory_manager'],
      isBanned: false,
    });
    const handler = makeHandler();

    const response = await withAuth(handler, { requiredRoles: ['inventory_manager'] })(
      makeRequest('valid-token')
    );

    expect(response.status).toBe(204);
    expect(handler).toHaveBeenCalledTimes(1);
  });

  it('forbids an authenticated user without any required role', async () => {
    const handler = makeHandler();
    const response = await withAuth(handler, { requiredRoles: ['admin'] })(
      makeRequest('valid-token')
    );

    expect(response.status).toBe(403);
    expect(await bodyOf(response)).toEqual({ error: 'Insufficient permissions' });
    expect(handler).not.toHaveBeenCalled();
  });

  it('treats an empty requiredRoles list as no role restriction', async () => {
    const handler = makeHandler();
    const response = await withAuth(handler, { requiredRoles: [] })(makeRequest('valid-token'));

    expect(response.status).toBe(204);
    expect(handler).toHaveBeenCalledTimes(1);
  });

  it('fails with 500 when the user lookup throws', async () => {
    const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    db.user.findUnique.mockRejectedValue(new Error('database offline'));
    const handler = makeHandler();

    const response = await withAuth(handler)(makeRequest('valid-token'));

    expect(response.status).toBe(500);
    expect(await bodyOf(response)).toEqual({ error: 'Authentication failed' });
    expect(handler).not.toHaveBeenCalled();
    expect(errorSpy).toHaveBeenCalledWith('Auth middleware error:', expect.any(Error));
    errorSpy.mockRestore();
  });

  it('converts a handler failure into a 500 instead of leaking it', async () => {
    const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    const handler = jest.fn(async () => {
      throw new Error('handler exploded');
    });

    const response = await withAuth(handler)(makeRequest('valid-token'));

    expect(response.status).toBe(500);
    expect(await bodyOf(response)).toEqual({ error: 'Authentication failed' });
    errorSpy.mockRestore();
  });
});

describe('optionalAuth', () => {
  it('calls the handler without a user when no token is present', async () => {
    const handler = makeHandler();
    const request = makeRequest();

    const response = await optionalAuth(handler)(request);

    expect(response.status).toBe(204);
    expect(handler).toHaveBeenCalledWith(request);
    expect((request as AuthenticatedRequest).user).toBeUndefined();
  });

  it('calls the handler without a user when the token is invalid', async () => {
    verify.mockImplementation(() => {
      throw new Error('invalid');
    });
    const handler = makeHandler();
    const request = makeRequest('bad-token');

    const response = await optionalAuth(handler)(request);

    expect(response.status).toBe(204);
    expect(handler).toHaveBeenCalledTimes(1);
    expect((request as AuthenticatedRequest).user).toBeUndefined();
  });

  it('ignores refresh tokens and continues anonymously', async () => {
    verify.mockReturnValue(payload({ type: 'refresh' }));
    const handler = makeHandler();
    const request = makeRequest('refresh-token');

    const response = await optionalAuth(handler)(request);

    expect(response.status).toBe(204);
    expect(handler).toHaveBeenCalledTimes(1);
    expect((request as AuthenticatedRequest).user).toBeUndefined();
    expect(db.user.findUnique).not.toHaveBeenCalled();
  });

  it('still rejects a banned user even when authentication is optional', async () => {
    db.user.findUnique.mockResolvedValue({ id: 'db-user-1', role: 'customer', isBanned: true });
    const handler = makeHandler();

    const response = await optionalAuth(handler)(makeRequest('valid-token'));

    expect(response.status).toBe(401);
    expect(await bodyOf(response)).toEqual({ error: 'User not found or banned' });
    expect(handler).not.toHaveBeenCalled();
  });

  it('attaches the user when a valid token is supplied', async () => {
    const request = makeRequest('valid-token');
    const handler = makeHandler();

    await optionalAuth(handler)(request);

    expect((request as AuthenticatedRequest).user).toEqual({
      ...payload(),
      _id: 'db-user-1',
    });
  });
});

describe('requireRoles', () => {
  it('wraps a handler with the supplied role requirement', async () => {
    const handler = makeHandler();

    const response = await requireRoles(['admin'])(handler)(makeRequest('valid-token'));

    expect(response.status).toBe(403);
    expect(handler).not.toHaveBeenCalled();
  });

  it('allows a matching role through the wrapper', async () => {
    verify.mockReturnValue(payload({ role: 'admin' }));
    db.user.findUnique.mockResolvedValue({ id: 'db-user-1', role: 'admin', isBanned: false });
    const handler = makeHandler();

    const response = await requireRoles(['admin'])(handler)(makeRequest('valid-token'));

    expect(response.status).toBe(204);
    expect(handler).toHaveBeenCalledTimes(1);
  });
});
