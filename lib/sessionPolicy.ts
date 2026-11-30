import { createHmac, timingSafeEqual } from 'node:crypto';

export const DAY_SECONDS = 24 * 60 * 60;
export const ACCESS_SECONDS = 10 * 60;
const PREFIX = 'fp1.';
const now = () => Math.floor(Date.now() / 1000);
export function newSessionDeadline(rememberMe = false): number {
  return now() + DAY_SECONDS * (rememberMe ? 7 : 1);
}
export function remainingSessionSeconds(expiresAt: number): number {
  return Math.max(0, expiresAt - now());
}
function signature(payload: string): Buffer {
  const secret = process.env.JWT_SECRET;
  if (!secret?.trim()) throw new Error('JWT_SECRET environment variable is required');
  return createHmac('sha256', secret).update('freshpick-session-v1:').update(payload).digest();
}
export function sealRefreshSession(token: string, expiresAt: number): string {
  if (!token || !Number.isSafeInteger(expiresAt) || remainingSessionSeconds(expiresAt) <= 0 || remainingSessionSeconds(expiresAt) > 7 * DAY_SECONDS) throw new Error('Invalid session deadline');
  const payload = Buffer.from(JSON.stringify({ token, expiresAt })).toString('base64url');
  return PREFIX + payload + '.' + signature(payload).toString('base64url');
}
export function readRefreshSession(value: string | undefined, allowExpired = false): { token: string; expiresAt: number } | null {
  if (!value?.startsWith(PREFIX) || value.length > 8192) return null;
  try {
    const parts = value.slice(PREFIX.length).split('.');
    if (parts.length !== 2) return null;
    const [payload, signed] = parts;
    const actual = Buffer.from(signed, 'base64url');
    const expected = signature(payload);
    if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return null;
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (typeof data.token !== 'string' || !data.token || !Number.isSafeInteger(data.expiresAt) || (!allowExpired && remainingSessionSeconds(data.expiresAt) <= 0) || remainingSessionSeconds(data.expiresAt) > 7 * DAY_SECONDS) return null;
    return { token: data.token, expiresAt: data.expiresAt };
  } catch { return null; }
}
