import type { NextRequest } from 'next/server';
import { POST } from '@/app/api/auth/logout/route';
import { authService } from '@/lib/services/authService';
import { managedLogout } from '@/lib/supabaseAuth';
import { readRefreshSession } from '@/lib/sessionPolicy';
import { clearAuthCookies } from '@/lib/utils/cookies';

jest.mock('@/lib/services/authService', () => ({ authService: { logout: jest.fn() } }));
jest.mock('@/lib/supabaseAuth', () => ({ managedLogout: jest.fn(), managedRefreshPrefix: 'sb:' }));
jest.mock('@/lib/sessionPolicy', () => ({ readRefreshSession: jest.fn() }));
jest.mock('@/lib/utils/cookies', () => ({ clearAuthCookies: jest.fn() }));

const logout = authService.logout as jest.Mock;
const request = (refreshToken?: string) => ({
  cookies: {
    get: (name: string) => (name === 'refreshToken' && refreshToken ? { value: refreshToken } : undefined),
  },
}) as unknown as NextRequest;

describe('POST /api/auth/logout', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (readRefreshSession as jest.Mock).mockReturnValue(null);
  });

  it('still succeeds and clears cookies when there is no refresh token', async () => {
    const response = await POST(request());

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ message: 'Logged out successfully' });
    expect(clearAuthCookies).toHaveBeenCalledWith(response);
    expect(logout).not.toHaveBeenCalled();
    expect(managedLogout).not.toHaveBeenCalled();
  });

  it('revokes the token from a sealed legacy session', async () => {
    (readRefreshSession as jest.Mock).mockReturnValue({ token: 'refresh-1', expiresAt: 1893456000 });

    const response = await POST(request('fp1.sealed-payload.signature'));

    expect(response.status).toBe(200);
    expect(logout).toHaveBeenCalledWith('refresh-1');
    expect(managedLogout).not.toHaveBeenCalled();
  });

  it('signs out managed sessions without forwarding the local prefix', async () => {
    await POST(request('sb:managed-refresh'));

    expect(managedLogout).toHaveBeenCalledWith('managed-refresh');
    expect(logout).not.toHaveBeenCalled();
  });

  it('treats a provider or database failure as a completed local logout', async () => {
    logout.mockRejectedValue(new Error('provider unavailable'));

    const response = await POST(request('legacy-refresh'));

    expect(response.status).toBe(200);
    expect(clearAuthCookies).toHaveBeenCalledWith(response);
  });
});
