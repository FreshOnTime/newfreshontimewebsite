import type { NextRequest } from 'next/server';
import { POST } from '@/app/api/auth/signin/route';
import { authService } from '@/lib/services/authService';
import { setAuthCookies } from '@/lib/utils/cookies';
import { ACCESS_SECONDS } from '@/lib/sessionPolicy';

jest.mock('@/lib/services/authService', () => ({ authService: { login: jest.fn() } }));
jest.mock('@/lib/utils/cookies', () => ({ setAuthCookies: jest.fn() }));
jest.mock('@/lib/utils/rateLimit', () => ({ withRateLimit: (handler: unknown) => handler }));
jest.mock('@/lib/prisma', () => ({ __esModule: true, default: { user: { findFirst: jest.fn() } } }));

const login = authService.login as jest.Mock;
const request = (body: unknown) => ({ headers: new Headers(), json: async () => body }) as unknown as NextRequest;
const credentials = { identifier: 'customer@example.com', password: 'StrongPass1' };

describe('POST /api/auth/signin', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('rejects missing credentials before authenticating', async () => {
    const response = await POST(request({ identifier: '', password: '' }));

    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({ error: 'Validation failed', details: expect.any(Object) });
    expect(login).not.toHaveBeenCalled();
  });

  it('returns 401 for invalid credentials', async () => {
    login.mockRejectedValue(new Error('Invalid credentials'));

    const response = await POST(request(credentials));

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ error: 'Invalid credentials' });
    expect(setAuthCookies).not.toHaveBeenCalled();
  });

  it('signs the customer in for a single day by default', async () => {
    login.mockResolvedValue({
      user: { _id: 'user-1', email: credentials.identifier },
      accessToken: 'access-token',
      refreshToken: 'refresh-token',
    });
    const before = Math.floor(Date.now() / 1000);

    const response = await POST(request(credentials));

    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ message: 'Login successful', user: { _id: 'user-1' } });
    expect(login).toHaveBeenCalledWith({ ...credentials, rememberMe: false });
    expect(setAuthCookies).toHaveBeenCalledWith(response, 'access-token', 'refresh-token', ACCESS_SECONDS, expect.any(Number));
    const deadline = (setAuthCookies as jest.Mock).mock.calls[0][4] as number;
    expect(deadline).toBeGreaterThanOrEqual(before + 86400);
    expect(deadline).toBeLessThanOrEqual(Math.floor(Date.now() / 1000) + 86400);
  });

  it('extends the session deadline when rememberMe is requested', async () => {
    login.mockResolvedValue({
      user: { _id: 'user-1' },
      accessToken: 'access-token',
      refreshToken: 'refresh-token',
    });
    const before = Math.floor(Date.now() / 1000);

    const response = await POST(request({ ...credentials, rememberMe: true }));

    expect(response.status).toBe(200);
    const deadline = (setAuthCookies as jest.Mock).mock.calls[0][4] as number;
    expect(deadline).toBeGreaterThanOrEqual(before + 7 * 86400);
  });
});
