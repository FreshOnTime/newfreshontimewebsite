import { createHash, randomBytes } from 'node:crypto';
import bcrypt from 'bcryptjs';

function digest(value: string) {
  return createHash('sha256').update(value).digest('hex');
}

// Indexed lookup avoids comparing a submitted link against every user's open tokens.
export function verificationId(token: string) {
  return 'verify-' + digest(token);
}

export function verificationProof(token: string, email: string) {
  return digest(JSON.stringify([token, email]));
}

export async function makeVerification(userId: string, email: string) {
  const token = randomBytes(32).toString('hex');
  const tokenHash = await bcrypt.hash(verificationProof(token, email), 10);
  const data = {
    id: verificationId(token), userId, tokenHash, type: 'verify' as const,
    expiresAt: new Date(Date.now() + 86400_000),
  };
  return { token, data };
}
