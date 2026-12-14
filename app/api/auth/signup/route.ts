import { createRegistrationHandler } from '@/lib/services/authRegistrationRoute';
import type { authService } from '@/lib/services/authService';
import { withRateLimit } from '@/lib/utils/rateLimit';
import crypto from 'crypto';
import { businessNameSchema } from '@/lib/businessOnboarding';
import bcrypt from 'bcryptjs';
import prisma from '@/lib/prisma';
import { sendVerificationEmail } from '@/lib/services/mailService';

// Preserve legacy signup's verification and business-name behavior; managed
// signup stays in the shared handler and never invokes this callback.
async function sendLegacyVerification(result: Awaited<ReturnType<typeof authService.signup>>) {
  try {
    // create verification token
    const rawToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = await bcrypt.hash(rawToken, 10);
    const expiresAt = new Date(Date.now() + 1000 * 60 * 60 * 24); // 24 hours

    await prisma.emailToken.create({
      data: {
        userId: result.user._id,
        tokenHash,
        type: 'verify',
        expiresAt,
      },
    });

    // send verification email (non-blocking)
    if (result.user.email) {
      await sendVerificationEmail(result.user.email, rawToken, result.user.resumeBusinessOnboarding === true ? 'business' : 'member').catch((e) => console.error('sendVerificationEmail error', e));
    }
  } catch (e) {
    console.error('Failed to create/send verification token', e);
  }
}

export const POST = withRateLimit(createRegistrationHandler({
  validateBusinessName(value) {
    const parsed = businessNameSchema.optional().safeParse(value);
    return parsed.success ? { success: true, name: parsed.data } : { success: false };
  },
  afterLegacySignup: sendLegacyVerification,
  explicitClientErrors: true,
}), 'auth');
