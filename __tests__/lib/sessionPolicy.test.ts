import { DAY_SECONDS, newSessionDeadline, readRefreshSession, sealRefreshSession, remainingSessionSeconds } from '@/lib/sessionPolicy';

const previous = process.env.JWT_SECRET;
beforeEach(() => {
  process.env.JWT_SECRET = 'session-policy-test-secret';
  jest.useFakeTimers().setSystemTime(new Date('2026-11-30T00:00:00Z'));
});
afterEach(() => {
  jest.useRealTimers();
  if (previous === undefined) delete process.env.JWT_SECRET;
  else process.env.JWT_SECRET = previous;
});
it.each([[false, 1], [true, 7]] as const)('uses a fixed deadline (remember me: %s)', (remember, days) => {
  const expiresAt = newSessionDeadline(remember);
  expect(remainingSessionSeconds(expiresAt)).toBe(days * DAY_SECONDS);
  const first = sealRefreshSession('sb:provider-refresh', expiresAt);
  jest.advanceTimersByTime(3600000);
  expect(readRefreshSession(first)).toEqual({ token: 'sb:provider-refresh', expiresAt });
  const rotated = sealRefreshSession('sb:rotated', expiresAt);
  expect(remainingSessionSeconds(expiresAt)).toBe(days * DAY_SECONDS - 3600);
  jest.advanceTimersByTime((days * DAY_SECONDS - 3600) * 1000);
  expect(readRefreshSession(rotated)).toBeNull();
  expect(readRefreshSession(rotated, true)?.expiresAt).toBe(expiresAt);
});
it('rejects a missing signing secret, an expired seal and an oversized cookie', () => {
  delete process.env.JWT_SECRET;
  expect(() => sealRefreshSession('sb:token', newSessionDeadline())).toThrow(/JWT_SECRET/);
  process.env.JWT_SECRET = 'session-policy-test-secret';
  const expired = sealRefreshSession('sb:token', newSessionDeadline());
  jest.advanceTimersByTime(DAY_SECONDS * 1000 + 1000);
  expect(readRefreshSession(expired)).toBeNull();
  expect(readRefreshSession(expired, true)?.token).toBe('sb:token');
  expect(readRefreshSession(`${'fp1.'}${'a'.repeat(9000)}`)).toBeNull();
  expect(remainingSessionSeconds(Math.floor(Date.now() / 1000) - 5)).toBe(0);
});
it('rejects raw, malformed, tampered and overlong sessions', () => {
  expect(readRefreshSession('sb:old')).toBeNull();
  const signed = sealRefreshSession('legacy-token', newSessionDeadline());
  expect(readRefreshSession(signed + '.extra')).toBeNull();
  const parts = signed.split('.');
  parts[1] = Buffer.from(JSON.stringify({ token: 'legacy-token', expiresAt: newSessionDeadline(true) })).toString('base64url');
  expect(readRefreshSession(parts.join('.'))).toBeNull();
  expect(() => sealRefreshSession('x', newSessionDeadline(true) + 1)).toThrow();
});
