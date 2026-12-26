import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

export const claimLinkDays = 30;

// The link is never stored. It is rebuilt from the listing's claimLinkId and a server secret,
// so a copy of the database alone does not give working links.
function signature(linkId: string) {
  const secret = process.env.JWT_SECRET;
  if (!secret?.trim()) throw new Error('JWT_SECRET environment variable is required');
  return createHmac('sha256', secret).update('claim-link:' + linkId).digest('hex').slice(0, 24);
}

export function newClaimLinkId() {
  return randomBytes(8).toString('hex');
}

export function claimToken(linkId: string) {
  return linkId + signature(linkId);
}

/** The link ID inside a token, or null when the token was not issued by this server. */
export function readClaimToken(token: unknown): string | null {
  if (typeof token !== 'string' || !/^[0-9a-f]{40}$/.test(token)) return null;
  const linkId = token.slice(0, 16);
  return timingSafeEqual(Buffer.from(token.slice(16)), Buffer.from(signature(linkId))) ? linkId : null;
}

export function claimLinkExpiry(now = new Date()) {
  return new Date(now.getTime() + claimLinkDays * 86400000);
}

export function claimLinkExpired(expiresAt: Date | null, now = new Date()) {
  return !expiresAt || expiresAt.getTime() <= now.getTime();
}
