import { z } from 'zod';
import type { Prisma } from '@prisma/client';
import prisma from '@/lib/prisma';
import { requireAdminSimple } from '@/lib/middleware/adminAuth';
import { newestFirst, quoteRow, quoteRowSelect, whatsAppRow, whatsAppSelect } from '@/lib/customerRequests';
import { growthReply as reply } from '@/lib/growthAccess';

export const dynamic = 'force-dynamic';
const query = z.object({
  page: z.coerce.number().int().min(1).max(100).default(1),
  // "s:<supplierId>" for a business page, "p:<listingId>" for an independent listing.
  business: z.string().regex(/^[sp]:[a-zA-Z0-9_-]{1,120}$/).optional(),
  type: z.enum(['order', 'booking', 'question', 'quote']).optional(),
});
const size = 25;

export const GET = requireAdminSimple(async req => {
  const parsed = query.safeParse(Object.fromEntries(new URL(req.url).searchParams));
  if (!parsed.success) return reply({ error: 'Invalid filters.' }, 400);
  const { page, business, type } = parsed.data;
  const [kind, id] = business?.split(':') ?? [];
  const requestWhere: Prisma.CustomerRequestWhereInput = {
    ...(kind === 's' ? { supplierId: id } : kind === 'p' ? { prospectId: id } : {}),
    ...(type && type !== 'quote' ? { type } : {}),
  };
  const quoteWhere: Prisma.FoodRequestWhereInput = kind === 's' ? { supplierId: id } : {};
  const wantRequests = type !== 'quote';
  const wantQuotes = (!type || type === 'quote') && kind !== 'p';
  const names = { supplier: { select: { name: true } }, prospect: { select: { name: true } } };
  const [requests, quotes, requestTotal, quoteTotal, suppliers, listings] = await Promise.all([
    wantRequests ? prisma.customerRequest.findMany({ where: requestWhere, select: { ...whatsAppSelect, ...names }, orderBy: { createdAt: 'desc' }, take: page * size }) : [],
    wantQuotes ? prisma.foodRequest.findMany({ where: quoteWhere, select: { ...quoteRowSelect, supplier: names.supplier }, orderBy: { createdAt: 'desc' }, take: page * size }) : [],
    wantRequests ? prisma.customerRequest.count({ where: requestWhere }) : 0,
    wantQuotes ? prisma.foodRequest.count({ where: quoteWhere }) : 0,
    prisma.supplier.findMany({ where: { OR: [{ customerRequests: { some: {} } }, { foodRequests: { some: {} } }] }, select: { id: true, name: true }, orderBy: { name: 'asc' } }),
    prisma.discoveryProspect.findMany({ where: { customerRequests: { some: { supplierId: null } } }, select: { id: true, name: true }, orderBy: { name: 'asc' } }),
  ]);
  const rows = [
    ...requests.map(row => ({ ...whatsAppRow(row), business: row.supplier?.name ?? row.prospect?.name ?? '' })),
    ...quotes.map(row => ({ ...quoteRow(row), business: row.supplier.name })),
  ].sort(newestFirst).slice((page - 1) * size, page * size);
  const total = requestTotal + quoteTotal;
  return reply({
    rows, total, page, pages: Math.max(1, Math.ceil(total / size)),
    businesses: [...suppliers.map(s => ({ value: 's:' + s.id, name: s.name })), ...listings.map(p => ({ value: 'p:' + p.id, name: p.name + ' (listing)' }))],
  });
});
