import type { NextRequest } from 'next/server';
import { POST } from '@/app/api/auth/register/route';
import { authService } from '@/lib/services/authService';
import { setAuthCookies } from '@/lib/utils/cookies';

jest.mock('@/lib/services/authService', () => ({ authService: { signup: jest.fn() } }));
jest.mock('@/lib/utils/cookies', () => ({ setAuthCookies: jest.fn() }));
jest.mock('@/lib/utils/rateLimit', () => ({ withRateLimit: (handler: unknown) => handler }));

const signup = authService.signup as jest.Mock;
const request = (body: unknown) => ({ headers: new Headers(), json: async () => body }) as unknown as NextRequest;
const validSignup = {
  firstName: 'Customer',
  email: 'customer@example.com',
  phoneNumber: '0771234567',
  password: 'StrongPass1',
};

describe('POST /api/auth/register', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('rejects an invalid signup payload before creating an account', async () => {
    const response = await POST(request({ firstName: '', phoneNumber: '123', password: 'weak' }));

    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({ error: 'Validation failed', details: expect.any(Object) });
    expect(signup).not.toHaveBeenCalled();
  });

  it('reports an existing account as a conflict', async () => {
    signup.mockRejectedValue(new Error('User with this email already exists'));

    const response = await POST(request(validSignup));

    expect(response.status).toBe(409);
    expect(await response.json()).toEqual({ error: 'User with this email already exists' });
  });

  it('creates the account, returns the user, and sets auth cookies', async () => {
    signup.mockResolvedValue({
      user: { _id: 'user-1', firstName: 'Customer' },
      accessToken: 'access-token',
      refreshToken: 'refresh-token',
    });

    const response = await POST(request(validSignup));

    expect(response.status).toBe(201);
    expect(await response.json()).toMatchObject({
      message: 'User registered successfully',
      user: { _id: 'user-1' },
    });
    expect(signup).toHaveBeenCalledWith(validSignup);
    expect(setAuthCookies).toHaveBeenCalledWith(response, 'access-token', 'refresh-token');
  });

  it('does not expose unexpected signup failures', async () => {
    signup.mockRejectedValue(new Error('connection reset'));

    const response = await POST(request(validSignup));

    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ error: 'Internal server error' });
  });
});
