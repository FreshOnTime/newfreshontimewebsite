import { createRegistrationHandler } from '@/lib/services/authRegistrationRoute';
import type { authService } from '@/lib/services/authService';
import { withRateLimit } from '@/lib/utils/rateLimit';
import { makeVerification } from '@/lib/services/verificationLink';
import { businessNameSchema } from '@/lib/businessOnboarding';
import prisma from '@/lib/prisma';
import { sendVerificationEmail } from '@/lib/services/mailService';

// Preserve legacy signup's verification and business-name behavior; managed
// signup stays in the shared handler and never invokes this callback.
async function sendLegacyVerification(result: Awaited<ReturnType<typeof authService.signup>>) {
  if (!result.user.email) return;
  try {
    const { token, data } = await makeVerification(result.user._id, result.user.email);
    await prisma.emailToken.create({ data });
    await sendVerificationEmail(result.user.email, token, result.user.resumeBusinessOnboarding ? 'business' : 'member');
  } catch {
    console.error('Verification unavailable. The user can request a fresh link from their dashboard.');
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
