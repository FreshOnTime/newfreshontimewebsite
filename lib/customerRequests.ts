// Orders, bookings and questions: saved when the customer presses the button, then finished in WhatsApp.
import { randomInt } from 'node:crypto';
import { Prisma } from '@prisma/client';
import { z } from 'zod';
import prisma from '@/lib/prisma';
import { publicMakerWhere, formatMakerPrice } from '@/lib/makers';
import { publicProspectWhere } from '@/lib/discovery';
import { publicPhone } from '@/lib/makerContacts';
import { sellsProducts } from '@/lib/offeringModel';
import { bookingRequestMessage, enquiryTotal, orderRequestMessage, questionRequestMessage, whatsAppHref, type EnquiryLine } from '@/lib/enquiry';
import { optionForType, requestProducts, requestTypes, type RequestType } from '@/lib/requestOptions';
import { colomboDateTime, formatColomboDateTime, neededAtProblem } from '@/lib/sriLankaTime';

export class RequestError extends Error {
  constructor(message: string, public status = 400) { super(message); }
}

const id = z.string().min(1).max(120).regex(/^[a-zA-Z0-9_-]+$/);
const oneLine = (max: number) => z.string().max(max).transform(value => value.replace(/\s+/g, ' ').trim());
export const customerRequestInput = z.object({
  supplierId: id.optional(),
  prospectId: id.optional(),
  type: z.enum(requestTypes),
  items: z.array(z.object({ id, quantity: z.number().int().min(1).max(999) }).strict()).max(50).optional(),
  typed: z.string().trim().max(1000).optional(),
  fulfilment: z.enum(['pickup', 'delivery']).optional(),
  date: z.string().max(10).optional(),
  time: z.string().max(5).optional(),
  people: z.number().int().min(1).max(100).optional(),
  name: oneLine(80).optional(),
  note: oneLine(500).optional(),
  text: z.string().trim().max(1000).optional(),
}).strict().refine(data => !!data.supplierId !== !!data.prospectId, 'Choose one business.');
export type CustomerRequestInput = z.infer<typeof customerRequestInput>;

export type RequestDetails = {
  lines?: { name: string; quantity: number; unitPrice: string | null }[];
  typed?: string; fulfilment?: 'pickup' | 'delivery'; people?: number; note?: string; text?: string; total?: number;
};

const alphabet = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'; // no 0, O, 1 or I
export const newReference = () => 'FP-' + Array.from({ length: 4 }, () => alphabet[randomInt(alphabet.length)]).join('');

async function findBusiness(input: Pick<CustomerRequestInput, 'supplierId' | 'prospectId'>) {
  if (input.supplierId) {
    const supplier = await prisma.supplier.findFirst({
      where: { ...publicMakerWhere, id: input.supplierId },
      select: { id: true, makerWhatsApp: true, requestOptions: true, requestNoticeHours: true, offeringModel: true },
    });
    if (!supplier) return null;
    const products = sellsProducts(supplier) ? await prisma.makerItem.findMany({
      where: { supplierId: supplier.id, published: true, moderationBlocked: false }, select: { id: true, name: true, price: true, contactWhatsApp: true },
    }) : [];
    return { supplierId: supplier.id, prospectId: null, whatsapp: supplier.makerWhatsApp, options: supplier.requestOptions, noticeHours: supplier.requestNoticeHours, products: requestProducts(products, supplier.makerWhatsApp) };
  }
  const listing = await prisma.discoveryProspect.findFirst({
    where: { ...publicProspectWhere, id: input.prospectId }, select: { id: true, whatsapp: true, requestOptions: true, canonicalSupplierId: true },
  });
  if (!listing) return null;
  return { supplierId: listing.canonicalSupplierId, prospectId: listing.id, whatsapp: listing.whatsapp, options: listing.requestOptions, noticeHours: 0, products: [] };
}

function neededTime(input: CustomerRequestInput, noticeHours: number, now: Date) {
  const neededAt = colomboDateTime(input.date ?? '', input.time ?? '');
  if (!neededAt) throw new RequestError('Choose a date and time.');
  const problem = neededAtProblem(neededAt, noticeHours, now);
  if (problem) throw new RequestError(problem);
  return neededAt;
}

function compose(input: CustomerRequestInput, business: NonNullable<Awaited<ReturnType<typeof findBusiness>>>, now: Date) {
  const { name, note } = input;
  if (input.type === 'question') {
    if (!input.text) throw new RequestError('Write your question.');
    return { neededAt: null, details: { text: input.text } satisfies RequestDetails, message: (reference: string) => questionRequestMessage({ text: input.text!, name, reference }) };
  }
  if (!name) throw new RequestError('Enter your name.');
  const neededAt = neededTime(input, business.noticeHours, now);
  const when = formatColomboDateTime(neededAt);
  if (input.type === 'booking') {
    if (!input.people) throw new RequestError('Enter the number of people.');
    const people = input.people;
    return { neededAt, details: { people, note } satisfies RequestDetails, message: (reference: string) => bookingRequestMessage({ when, people, name, note, reference }) };
  }
  if (!input.fulfilment) throw new RequestError('Choose pickup or delivery.');
  const fulfilment = input.fulfilment;
  let lines: (EnquiryLine & { quantity: number })[] = [];
  if (business.products.length) {
    if (!input.items?.length) throw new RequestError('Choose at least one item.');
    lines = input.items.map(({ id: itemId, quantity }) => {
      // Names and prices come from the database, never from the browser.
      const product = business.products.find(item => item.id === itemId);
      if (!product) throw new RequestError('An item is no longer available. Reload the page and choose again.', 409);
      return { name: product.name, quantity, unitPrice: product.price?.toString() ?? null };
    });
  } else if (!input.typed) throw new RequestError('Type what you would like to order.');
  const typed = business.products.length ? undefined : input.typed;
  const details: RequestDetails = {
    fulfilment, note, typed,
    lines: lines.map(line => ({ name: line.name, quantity: line.quantity, unitPrice: line.unitPrice == null ? null : String(line.unitPrice) })),
    total: typed ? undefined : enquiryTotal(lines),
  };
  return { neededAt, details, message: (reference: string) => orderRequestMessage({ lines, typed, fulfilment, when, name, note, reference }) };
}

export async function createCustomerRequest(input: CustomerRequestInput, now = new Date()) {
  const business = await findBusiness(input);
  if (!business) throw new RequestError('This business is not available.', 404);
  const whatsapp = publicPhone(business.whatsapp);
  if (!whatsapp || !business.options.includes(optionForType[input.type])) throw new RequestError('This business does not take that request on WhatsApp. Contact it directly.', 409);
  const request = compose(input, business, now);
  for (let attempt = 0; ; attempt++) {
    const reference = newReference();
    const message = request.message(reference);
    try {
      await prisma.customerRequest.create({
        data: {
          reference, type: input.type, supplierId: business.supplierId, prospectId: business.prospectId,
          customerName: input.name || null, neededAt: request.neededAt, message,
          details: request.details as Prisma.InputJsonValue,
        },
      });
      return { reference, message, href: whatsAppHref(whatsapp, message)! };
    } catch (error) {
      // Another request took the same four characters. Draw again.
      if (attempt < 4 && error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') continue;
      throw error;
    }
  }
}

// ----------------------------------------------------------------------------
// The owner's and admin's list. WhatsApp requests and quote requests together.
// ----------------------------------------------------------------------------

export const requestStatuses = ['new', 'confirmed', 'declined', 'completed'] as const;
export type RequestStatus = typeof requestStatuses[number];

export type RequestRow = {
  id: string; source: 'whatsapp' | 'quote'; type: RequestType | 'quote';
  status: RequestStatus | 'quoted'; createdAt: string; neededAt: string | null;
  name: string | null; reference: string | null; summary: string[]; business?: string;
};

export const whatsAppSelect = {
  id: true, type: true, status: true, createdAt: true, neededAt: true, customerName: true, reference: true, details: true,
} satisfies Prisma.CustomerRequestSelect;
export const quoteRowSelect = {
  id: true, title: true, requirement: true, quantity: true, budget: true, status: true, createdAt: true, neededBy: true,
} satisfies Prisma.FoodRequestSelect;

export function whatsAppRow(row: Prisma.CustomerRequestGetPayload<{ select: typeof whatsAppSelect }>): RequestRow {
  const d = (row.details ?? {}) as RequestDetails;
  const summary = row.type === 'order' ? [
    ...(d.typed ? [d.typed] : (d.lines ?? []).map(line => `${line.quantity} × ${line.name}`)),
    ...(d.total === undefined ? [] : ['Estimated total: ' + formatMakerPrice(d.total)]),
    d.fulfilment === 'delivery' ? 'Delivery' : 'Pickup',
  ] : row.type === 'booking' ? [`${d.people} ${d.people === 1 ? 'person' : 'people'}`] : [d.text ?? ''];
  return {
    id: row.id, source: 'whatsapp', type: row.type as RequestType, status: row.status as RequestStatus,
    createdAt: row.createdAt.toISOString(), neededAt: row.neededAt?.toISOString() ?? null,
    name: row.customerName, reference: row.reference, summary: [...summary, ...(d.note ? ['Note: ' + d.note] : [])],
  };
}

/** Quote requests keep their own steps; they are shown here under the closest status. */
export function quoteRow(row: Prisma.FoodRequestGetPayload<{ select: typeof quoteRowSelect }>, now = new Date()): RequestRow {
  const expired = (row.status === 'open' || row.status === 'quoted') && row.neededBy <= now;
  const status = expired || row.status === 'closed' ? 'completed' : row.status === 'selected' ? 'confirmed' : row.status === 'quoted' ? 'quoted' : 'new';
  return {
    id: row.id, source: 'quote', type: 'quote', status, createdAt: row.createdAt.toISOString(), neededAt: row.neededBy.toISOString(),
    name: null, reference: null,
    summary: [row.title, row.requirement, `Quantity: ${row.quantity}`, ...(row.budget ? ['Budget: ' + formatMakerPrice(row.budget)] : []), ...(expired ? ['Expired'] : [])],
  };
}

export const newestFirst = (a: { createdAt: string }, b: { createdAt: string }) => b.createdAt.localeCompare(a.createdAt);

export async function supplierRequests(supplierId: string) {
  const [requests, quotes] = await Promise.all([
    prisma.customerRequest.findMany({ where: { supplierId }, select: whatsAppSelect, orderBy: { createdAt: 'desc' }, take: 300 }),
    prisma.foodRequest.findMany({ where: { supplierId }, select: quoteRowSelect, orderBy: { createdAt: 'desc' }, take: 100 }),
  ]);
  return [...requests.map(whatsAppRow), ...quotes.map(row => quoteRow(row))].sort(newestFirst);
}

export async function newRequestCount(supplierId: string, now = new Date()) {
  const [requests, quotes] = await Promise.all([
    prisma.customerRequest.count({ where: { supplierId, status: 'new' } }),
    prisma.foodRequest.count({ where: { supplierId, status: 'open', neededBy: { gt: now } } }),
  ]);
  return requests + quotes;
}

/** Only the owning business can change a status. "Confirmed" is remembered for the results page. */
export async function setRequestStatus(supplierId: string, requestId: string, status: RequestStatus) {
  return prisma.$transaction(async tx => {
    const row = await tx.customerRequest.findFirst({ where: { id: requestId, supplierId }, select: { confirmedAt: true } });
    if (!row) return false;
    const confirmedAt = status === 'confirmed' ? row.confirmedAt ?? new Date() : status === 'completed' ? row.confirmedAt : null;
    await tx.customerRequest.update({ where: { id: requestId }, data: { status, confirmedAt } });
    return true;
  });
}
