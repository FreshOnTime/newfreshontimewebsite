import type { NextRequest } from 'next/server';
import prisma from '@/lib/prisma';
import { verifyToken } from '@/lib/auth';
import { checkRateLimit, getClientIP, validateOrigin } from '@/lib/middleware/adminAuth';
import { readClaimToken } from '@/lib/claimLink';
import { claimFailure, ownerAction, submitOwnerResponse } from '@/lib/claimService';
import { growthReply as reply } from '@/lib/growthAccess';

export const dynamic = 'force-dynamic';

// Only a button press reaches this handler. Opening the link (as WhatsApp does to build a preview) records nothing.
export async function POST(req: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  if (!validateOrigin(req)) return reply({ error: 'Invalid request origin.' }, 403);
  if (!checkRateLimit('claim-link:' + getClientIP(req), 20, 60000)) return reply({ error: 'Too many attempts. Wait a minute.' }, 429);
  const linkId = readClaimToken((await params).token);
  if (!linkId) return reply({ error: 'This link is not valid.' }, 404);
  const parsed = ownerAction.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return reply({ error: parsed.error.issues[0]?.message ?? 'Check the fields.' }, 400);
  try {
    const user = parsed.data.action === 'claim' ? await verifyToken(req) : null;
    if (parsed.data.action === 'claim' && !user) return reply({ error: 'Sign in to claim this page.' }, 401);
    const listing = await prisma.discoveryProspect.findUnique({ where: { claimLinkId: linkId }, select: { id: true } });
    if (!listing) return reply({ error: 'This link has been replaced. Ask us for a new one.' }, 410);
    await submitOwnerResponse({ prospectId: listing.id, input: parsed.data, source: 'link', linkId, userId: user?.userId });
    return reply({ ok: true });
  } catch (error) {
    return claimFailure(error);
  }
}
