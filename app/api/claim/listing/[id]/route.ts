import type { NextRequest } from 'next/server';
import { verifyToken } from '@/lib/auth';
import { checkRateLimit, getClientIP, validateOrigin } from '@/lib/middleware/adminAuth';
import { claimFailure, ownerAction, submitOwnerResponse } from '@/lib/claimService';
import { growthReply as reply } from '@/lib/growthAccess';

export const dynamic = 'force-dynamic';

/** The public "Claim this business" button. These visitors must say how they are connected to the business. */
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!validateOrigin(req)) return reply({ error: 'Invalid request origin.' }, 403);
  if (!checkRateLimit('claim-public:' + getClientIP(req), 10, 60000)) return reply({ error: 'Too many attempts. Wait a minute.' }, 429);
  const { id } = await params;
  const parsed = ownerAction.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return reply({ error: parsed.error.issues[0]?.message ?? 'Check the fields.' }, 400);
  const input = parsed.data;
  if (input.action === 'publish') return reply({ error: 'This listing is already public.' }, 400);
  if ((input.connection?.length ?? 0) < 10) return reply({ error: 'Explain how you are connected to this business.' }, 400);
  if ((input.action === 'changes' || input.action === 'decline') && !input.contact) {
    return reply({ error: 'Enter a WhatsApp number so we can reply, such as 077 123 4567.' }, 400);
  }
  try {
    const user = input.action === 'claim' ? await verifyToken(req) : null;
    if (input.action === 'claim' && !user) return reply({ error: 'Sign in to claim this page.' }, 401);
    await submitOwnerResponse({ prospectId: id, input, source: 'public', userId: user?.userId });
    return reply({ ok: true });
  } catch (error) {
    return claimFailure(error);
  }
}
