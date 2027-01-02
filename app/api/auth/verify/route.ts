import { verificationId, verificationProof } from '@/lib/services/verificationLink';
import { deliverAfterCommit, queueBusinessMail } from '@/lib/services/businessDelivery';
import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import bcrypt from 'bcryptjs';
import { managedVerify, managedUser, managedError, supabaseAuthEnabled } from '@/lib/supabaseAuth';
import { isRateLimited, makeKey } from '@/lib/middleware/rateLimiter';

export async function POST(request: NextRequest) {
  if (!supabaseAuthEnabled()) return NextResponse.json({ error: 'Verification temporarily unavailable' }, { status: 503 });
  const ip = request.headers.get('x-forwarded-for') || 'unknown';
  if (isRateLimited(makeKey('supabase-verify', ip), 20, 600000)) return NextResponse.json({ error: 'Too many attempts' }, { status: 429 });
  const body = await request.json().catch(() => null);
  if (typeof body?.token !== 'string' || !body.token || body.token.length > 1024) return NextResponse.json({ error: 'Invalid verification link' }, { status: 400 });
  try {
    await managedUser(await managedVerify(body.token, 'email'), true);
    return NextResponse.json({ message: 'Your email is verified. You can sign in now.' });
  } catch (error) { return managedError(error); }
}

export const GET = async (request: NextRequest) => {
  try {
    const { searchParams } = new URL(request.url);
    const token = searchParams.get('token');
    if (!token || token.length > 1024) return NextResponse.json({ error: 'Token required' }, { status: 400 });
    // Each attempt compares against every open token, so it needs the same limit as the POST route.
    const ip = request.headers.get('x-forwarded-for') || 'unknown';
    if (isRateLimited(makeKey('email-verify', ip), 20, 600000)) return NextResponse.json({ error: 'Too many attempts' }, { status: 429 });

    const invalid = () => NextResponse.json({ error: 'Invalid or expired link. Sign in and request a new link from your dashboard.' }, { status: 400 });
    if (!/^[a-f0-9]{64}$/.test(token)) return invalid();
    const matched = await prisma.emailToken.findUnique({
      where: { id: verificationId(token) },
      include: { user: { select: { email: true, isBanned: true, supabaseAuthId: true } } },
    });
    if (!matched || matched.type !== 'verify' || matched.expiresAt <= new Date()
        || !matched.user.email || matched.user.isBanned || matched.user.supabaseAuthId) return invalid();
    const email = matched.user.email;
    if (!await bcrypt.compare(verificationProof(token, email), matched.tokenHash)) return invalid();

    const result = await prisma.$transaction(async tx => {
      const userId = matched.userId;
      const consumed = await tx.emailToken.deleteMany({
        where: { id: matched.id, userId, type: 'verify', expiresAt: { gt: new Date() } },
      });
      if (!consumed.count) return null;
      const updated = await tx.user.updateMany({
        where: { id: userId, email, isBanned: false, isEmailVerified: false, supabaseAuthId: null },
        data: { isEmailVerified: true },
      });
      if (!updated.count) return null;
      await tx.emailToken.deleteMany({ where: { userId, type: 'verify' } });
      const account = await tx.user.findUnique({ where: { id: userId },
        select: { supplier: { select: { id: true, name: true, city: true, makerTown: true, makerPublished: true, applicationStatus: true, reviewVersion: true } } } });
      const business = account?.supplier;
      if (!business) return [];
      const { id, applicationStatus: status, reviewVersion } = business;
      if (status !== 'pending' && status !== 'approved' && status !== 'rejected') return [];
      const key = status === 'pending' ? 'business-submitted:' + id + ':' + userId
        : 'business-review:' + id + ':' + reviewVersion + ':' + userId;
      return [await queueBusinessMail(tx, email, key, status === 'pending' ? 'submitted' : status, business)];
    }, { isolationLevel: 'Serializable' });
    if (!result) return invalid();
    deliverAfterCommit(result);
    return NextResponse.json({ message: 'Email verified' });
  } catch {
    return NextResponse.json({ error: 'Verification could not finish. Try the link again.' }, { status: 503 });
  }
};
