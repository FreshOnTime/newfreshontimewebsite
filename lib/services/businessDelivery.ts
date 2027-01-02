import { absoluteUrl } from '@/lib/config/site';
import { authEmailTemplate } from './authEmailTemplates';
import { makeVerification } from './verificationLink';
import { after } from 'next/server';
import type { Prisma } from '@prisma/client';
import { businessStatusEmail } from './lifecycleEmailTemplates';
import { processEmailOutbox } from './emailOutboxService';

export async function queueBusinessMail(
  tx: Prisma.TransactionClient, recipient: string, dedupeKey: string,
  status: Parameters<typeof businessStatusEmail>[0], details: NonNullable<Parameters<typeof businessStatusEmail>[2]>,
) {
  const row = await tx.emailOutbox.upsert({
    where: { dedupeKey }, create: { recipient, ...businessStatusEmail(status, undefined, { ...details, accountEmail: recipient }), dedupeKey },
    update: {}, select: { id: true },
  });
  return row?.id;
}

// Only schedule after the caller's database transaction commits.
export function deliverAfterCommit(ids: (string | undefined)[]) {
  if (!ids.some(Boolean)) return;
  try {
    after(async () => {
      for (const id of ids) {
        if (id) await processEmailOutbox(1, id).catch(() => console.error('Business mail remains queued.'));
      }
    });
  } catch {
    console.error('Immediate delivery unavailable. Scheduled worker will retry.');
  }
}

// An unverified inbox gets only a verification link. Verification queues the
// latest decision using the same key as the review transaction.
export async function queueOwnerVerification(
  tx: Prisma.TransactionClient, userId: string, email: string,
) {
  const { token, data } = await makeVerification(userId, email);
  await tx.emailToken.create({ data });
  const template = authEmailTemplate('businessVerify', absoluteUrl('/auth/verify?token=' + token));
  const mail = await tx.emailOutbox.create({
    data: { recipient: email, ...template, dedupeKey: 'verification:' + data.id },
    select: { id: true },
  });
  return mail.id;
}
