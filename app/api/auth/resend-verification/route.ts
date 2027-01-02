import { NextRequest, NextResponse } from 'next/server';
import { verifyToken } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { makeVerification } from '@/lib/services/verificationLink';
import { frontendUrl } from '@/lib/services/mailService';
import { authEmailTemplate } from '@/lib/services/authEmailTemplates';
import { processEmailOutbox } from '@/lib/services/emailOutboxService';
import { isRateLimited } from '@/lib/middleware/rateLimiter';

const reply = (message: string, status: number) =>
  NextResponse.json({ message }, { status, headers: { 'Cache-Control': 'no-store' } });

export async function POST(request: NextRequest) {
  if (request.headers.get('x-freshpick-action') !== 'verify-email') return reply('Invalid request.', 400);
  const session = await verifyToken(request);
  if (!session) return reply('Sign in to request a link.', 401);
  const userId = session.userId;
  const wait = () => reply('Please wait a minute between requests. You can request up to five links per hour.', 429);
  if (isRateLimited('resend:' + userId, 10, 3600_000)) return wait();
  try {
    const result = await prisma.$transaction(async tx => {
      const user = await tx.user.findUnique({ where: { id: userId },
        select: { email: true, isBanned: true, isEmailVerified: true, supplierId: true, supabaseAuthId: true } });
      if (!user?.email || user.isBanned || user.supabaseAuthId || user.isEmailVerified) return 'ineligible';
      const recent = await tx.emailToken.findMany({
        where: { userId, type: 'verify', createdAt: { gt: new Date(Date.now() - 3600_000) } },
        orderBy: { createdAt: 'desc' }, take: 5, select: { createdAt: true },
      });
      if (recent.length >= 5 || recent[0]?.createdAt.getTime() > Date.now() - 60000) return 'limited';
      const { token, data } = await makeVerification(userId, user.email);
      await tx.emailToken.create({ data });
      const template = authEmailTemplate(user.supplierId ? 'businessVerify' : 'verify',
        frontendUrl() + '/auth/verify?token=' + token);
      return tx.emailOutbox.create({ data: { ...template, recipient: user.email,
        dedupeKey: 'verification:' + data.id }, select: { id: true } });
    }, { isolationLevel: 'Serializable' });
    if (result === 'ineligible') return reply('Check your account email and verification status.', 409);
    if (result === 'limited') return wait();
    const delivery = await processEmailOutbox(1, result.id).catch(() => null);
    return delivery?.sent
      ? reply('Check your inbox and spam folder. Your link expires in 24 hours.', 200)
      : reply('Your link is queued. Delivery is delayed. You can still check your status here.', 202);
  } catch (error) {
    if ((error as { code?: string })?.code === 'P2034') return wait();
    return reply('Could not request a link. Please try again later.', 503);
  }
}
