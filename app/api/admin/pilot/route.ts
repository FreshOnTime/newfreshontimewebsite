import { requireAdminSimple } from '@/lib/middleware/adminAuth';
import { pilotResults } from '@/lib/pilotResults';
import { growthReply as reply } from '@/lib/growthAccess';

export const dynamic = 'force-dynamic';
export const GET = requireAdminSimple(async () => reply(await pilotResults()));
