/** Card details for saved businesses. Public listings only; nothing about who saved them. */
import { NextRequest } from 'next/server';
import { z } from 'zod';
import prisma from '@/lib/prisma';
import { directoryProspectWhere, listingProspectSelect } from '@/lib/discovery';
import { listingSupplierSelect } from '@/lib/directoryListings';
import { publicMakerWhere } from '@/lib/makers';
import { prospectListing, supplierListing } from '@/lib/listingView';
import { validateOrigin } from '@/lib/middleware/adminAuth';
import { rateLimit } from '@/lib/utils/rateLimit';

const input = z.object({ hrefs: z.array(z.string().max(200).regex(/^\/(?:places|makers)\/[a-z0-9-]+$/)).min(1).max(100) }).strict();
const reply = (body: object, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'private, no-store' } });

export async function POST(req: NextRequest) {
  if (!validateOrigin(req)) return reply({ error: 'Invalid origin.' }, 403);
  const limited = await rateLimit(req);
  if (limited) return limited;
  const parsed = input.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return reply({ error: 'Send between 1 and 100 business pages.' }, 400);
  const keys = (prefix: string) => [...new Set(parsed.data.hrefs.filter(href => href.startsWith(prefix)).map(href => href.slice(prefix.length)))];
  const handles = keys('/makers/'), ids = keys('/places/');
  try {
    const [suppliers, prospects] = await Promise.all([
      handles.length ? prisma.supplier.findMany({ where: { ...publicMakerWhere, makerHandle: { in: handles } }, select: listingSupplierSelect }) : [],
      ids.length ? prisma.discoveryProspect.findMany({ where: { AND: [directoryProspectWhere, { id: { in: ids } }] }, select: listingProspectSelect }) : [],
    ]);
    return reply({ cards: [...suppliers.flatMap(supplier => supplierListing(supplier) ?? []), ...prospects.map(prospectListing)] });
  } catch (error) {
    console.error('Saved business cards unavailable', error instanceof Error ? error.name : 'unknown');
    return reply({ error: 'Saved businesses are temporarily unavailable.' }, 503);
  }
}
