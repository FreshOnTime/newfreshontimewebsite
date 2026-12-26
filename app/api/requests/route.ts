import type { NextRequest } from 'next/server';
import { checkRateLimit, getClientIP, validateOrigin } from '@/lib/middleware/adminAuth';
import { createCustomerRequest, customerRequestInput, RequestError } from '@/lib/customerRequests';
import { growthReply as reply } from '@/lib/growthAccess';

export const dynamic = 'force-dynamic';

/** Saves an order, booking or question and returns the WhatsApp link. No account is needed. */
export async function POST(req: NextRequest) {
  if (!validateOrigin(req)) return reply({ error: 'Invalid request origin.' }, 403);
  if (!checkRateLimit('customer-request:' + getClientIP(req), 10, 60000)) return reply({ error: 'Too many requests. Wait a minute.' }, 429);
  const parsed = customerRequestInput.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return reply({ error: 'Check the fields and try again.' }, 400);
  try {
    return reply(await createCustomerRequest(parsed.data), 201);
  } catch (error) {
    if (error instanceof RequestError) return reply({ error: error.message }, error.status);
    console.error('Customer request failed', error);
    return reply({ error: 'Unable to save your request. Please try again.' }, 503);
  }
}
