import { NextRequest, NextResponse } from 'next/server';
import { authService } from '@/lib/services/authService';
import { managedRefresh, managedRefreshPrefix, managedSessionResponse, managedError, ManagedAuthError, supabaseAuthEnabled } from '@/lib/supabaseAuth';
import { clearAuthCookies, setAuthCookies } from '@/lib/utils/cookies';
import { ACCESS_SECONDS, readRefreshSession } from '@/lib/sessionPolicy';

function expired() {
  const response = NextResponse.json({ error: 'Your session has expired. Please sign in again.', code: 'SESSION_EXPIRED' }, { status: 401, headers: { 'Cache-Control': 'no-store' } });
  clearAuthCookies(response);
  return response;
}
export async function POST(request: NextRequest) {
  const session = readRefreshSession(request.cookies.get('refreshToken')?.value);
  // Old unsigned refresh cookies cannot start a new seven-day window.
  if (!session) return expired();
  const { token: refreshToken, expiresAt } = session;
  if (refreshToken.startsWith(managedRefreshPrefix)) {
    if (!supabaseAuthEnabled()) return NextResponse.json({ error: 'Authentication temporarily unavailable' }, { status: 503 });
    try {
      return await managedSessionResponse(await managedRefresh(refreshToken.slice(managedRefreshPrefix.length)), false, expiresAt);
    } catch (error) {
      if (error instanceof ManagedAuthError && error.status === 401) return expired();
      return managedError(error);
    }
  }
  try {
    const result = await authService.refreshToken(refreshToken);
    const response = NextResponse.json({ message: 'Tokens refreshed successfully' });
    setAuthCookies(response, result.accessToken, result.refreshToken, ACCESS_SECONDS, expiresAt);
    return response;
  } catch (error) {
    if (error instanceof Error && ['Invalid or expired refresh token', 'Sign in using your verified email', 'Account is banned', 'Session expired'].includes(error.message)) return expired();
    return NextResponse.json({ error: 'Authentication temporarily unavailable' }, { status: 503 });
  }
}
