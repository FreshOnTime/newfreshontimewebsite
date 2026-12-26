import { absoluteUrl } from './config/site';

type Amount = number | string | { toString(): string };
export type EnquiryLine = { name: string; quantity?: number; option?: string | null; unitPrice?: Amount | null };

export const maxEnquiryQuantity = 999;

export function clampQuantity(value: number) {
  return Number.isFinite(value) ? Math.min(maxEnquiryQuantity, Math.max(1, Math.trunc(value))) : 1;
}

/** LKR 1,490 or LKR 1,490.50. */
export function formatLkr(amount: number) {
  return 'LKR ' + amount.toLocaleString('en-LK', { minimumFractionDigits: Number.isInteger(amount) ? 0 : 2, maximumFractionDigits: 2 });
}

/** Sums in cents. Returns undefined unless every line has a real price, so a partial total is never shown. */
export function enquiryTotal(lines: readonly EnquiryLine[]) {
  let cents = 0;
  for (const { unitPrice, quantity = 1 } of lines) {
    const price = unitPrice == null ? NaN : Number(unitPrice.toString());
    if (!Number.isFinite(price) || price <= 0) return undefined;
    cents += Math.round(price * 100) * quantity;
  }
  return lines.length ? cents / 100 : undefined;
}

/** The one product enquiry used by every WhatsApp and email link. Lines without valid data are left out. */
export function productEnquiry(lines: readonly EnquiryLine[], url: string, readyAt?: string) {
  const single = lines.length === 1 ? lines[0] : undefined;
  const total = enquiryTotal(lines);
  const details = single
    ? [
        'Product: ' + single.name,
        ...(single.quantity ? ['Quantity: ' + single.quantity] : []),
        ...(single.option?.trim() ? ['Selected Option: ' + single.option.trim()] : []),
      ]
    : ['Products:', ...lines.map(line => `${line.quantity ?? 1} × ${line.name}${line.option?.trim() ? ` (${line.option.trim()})` : ''}`)];
  return [
    `Hi, I found your business on Freshpick and would like to enquire about the following ${single ? 'product' : 'products'}.`,
    '',
    ...details,
    ...(readyAt ? ['Batch Ready: ' + readyAt] : []),
    ...(total === undefined ? [] : ['Estimated Total: ' + formatLkr(total)]),
    `${single ? 'Product' : 'Catalogue'} Link: ${absoluteUrl(url)}`,
    '',
    'Could you please confirm availability and delivery options?',
    '',
    'Thank you.',
  ].join('\n');
}

export function businessEnquiry(url: string) {
  return [
    'Hi, I found your business on Freshpick and would like to make an enquiry.',
    '',
    'Business Page: ' + absoluteUrl(url),
    '',
    'Thank you.',
  ].join('\n');
}

type RequestMessageBase = { name?: string; note?: string; reference: string };

function requestMessage(opening: string, body: readonly string[], { name, note, reference }: RequestMessageBase) {
  return [
    opening,
    '',
    ...body,
    ...(name ? ['Name: ' + name] : []),
    ...(note ? ['Note: ' + note] : []),
    '',
    'Ref: ' + reference,
  ].join('\n');
}

/** An order request. Pass `lines` for chosen products, or `typed` when the business lists none. */
export function orderRequestMessage(order: RequestMessageBase & { lines: readonly EnquiryLine[]; typed?: string; fulfilment: 'pickup' | 'delivery'; when: string }) {
  const total = order.typed ? undefined : enquiryTotal(order.lines);
  return requestMessage('Hi, I found you on FreshPick and would like to order.', [
    ...(order.typed ? [order.typed] : order.lines.map(line => `${clampQuantity(line.quantity ?? 1)} × ${line.name}`)),
    ...(total === undefined ? [] : ['Estimated total: ' + formatLkr(total)]),
    `${order.fulfilment === 'delivery' ? 'Delivery' : 'Pickup'}: ${order.when}`,
  ], order);
}

export function bookingRequestMessage(booking: RequestMessageBase & { when: string; people: number }) {
  return requestMessage('Hi, I found you on FreshPick and would like to book a table.', [
    'Date: ' + booking.when,
    'People: ' + booking.people,
  ], booking);
}

export function questionRequestMessage(question: RequestMessageBase & { text: string }) {
  return requestMessage('Hi, I found you on FreshPick and have a question.', [question.text, ...(question.name ? [''] : [])], question);
}

/** The message an admin copies and sends to a business by hand. */
export function claimInviteMessage(name: string, url: string) {
  return `Hi! We’ve made a free FreshPick page for ${name}. Have a look and claim it (about 2 minutes): ${url}`;
}

/** Only complete international numbers produce a link. */
export function whatsAppHref(phone: string | null | undefined, message: string) {
  return phone && /^\+[1-9]\d{7,14}$/.test(phone) ? `https://wa.me/${phone.slice(1)}?text=${encodeURIComponent(message)}` : undefined;
}
export function emailHref(email: string, subject: string, message: string) {
  return `mailto:${encodeURIComponent(email).replace('%40', '@')}?subject=${encodeURIComponent('FreshPick enquiry: ' + subject)}&body=${encodeURIComponent(message)}`;
}
