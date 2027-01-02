import { timingSafeEqual } from 'node:crypto';
import { processEmailOutbox } from '@/lib/services/emailOutboxService';

export const maxDuration = 60;
export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  const auth = Buffer.from(request.headers.get('authorization') || '');
  const expected = Buffer.from('Bearer ' + secret);
  if (!secret || auth.length !== expected.length || !timingSafeEqual(auth, expected)) {
    return new Response(null, { status: 401 });
  }
  let sent = 0, failed = 0;
  const deadline = Date.now() + 30000;
  try {
    for (let batch = 0; batch < 20 && Date.now() < deadline; batch++) {
      const result = await processEmailOutbox();
      sent += result.sent;
      failed += result.failed;
      if (result.sent + result.failed < 2) break;
    }
    return Response.json({ sent, failed }, { status: failed ? 503 : 200 });
  } catch {
    return Response.json({ error: 'Outbox unavailable' }, { status: 503 });
  }
}
