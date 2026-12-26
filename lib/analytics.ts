/**
 * Google Analytics 4 events. Definitions: docs/analytics-events.md.
 * Never pass names of people, contact details, search text, free text or account ids.
 */
export type AnalyticsEvent =
  | 'search' | 'view_item_list' | 'select_item' | 'view_item'
  | 'select_business' | 'view_business'
  | 'whatsapp_click' | 'product_enquiry' | 'contact_business'
  | 'share_product' | 'share_business'
  | 'begin_business_registration' | 'complete_business_registration'
  | 'category_selected' | 'location_selected';
export type AnalyticsParams = Record<string, string | number | boolean | undefined>;

/** The only query parameters sent to Analytics. Everything else may hold tokens or typed text. */
const publicParams = ['page', 'type', 'specialty', 'kind', 'sort', 'scope', 'dietary', 'utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'gclid'];

/** A page address that is safe to send. Private collection links are bearer tokens, so their path is replaced. */
export function safePageLocation(href: string) {
  const url = new URL(href);
  const path = url.pathname.startsWith('/collections/') ? '/collections/shared'
    : url.pathname.startsWith('/claim/') && !url.pathname.startsWith('/claim/listing/') ? '/claim/link' : url.pathname;
  const kept = new URLSearchParams();
  for (const name of publicParams) {
    const value = url.searchParams.get(name);
    if (value) kept.set(name, value.slice(0, 100));
  }
  return url.origin + path + (kept.size ? '?' + kept.toString() : '');
}

const waiting: [AnalyticsEvent, AnalyticsParams][] = [];

function send(event: AnalyticsEvent, params: AnalyticsParams) {
  const known = Object.fromEntries(Object.entries(params).filter(([, value]) => value !== undefined && value !== ''));
  window.gtag('event', event, known);
}

/** Safe to call before Analytics has started, or when it is not configured. */
export function trackEvent(event: AnalyticsEvent, params: AnalyticsParams = {}) {
  if (typeof window === 'undefined') return;
  const entry: [AnalyticsEvent, AnalyticsParams] = [event, { ...params, page_location: safePageLocation(window.location.href) }];
  try {
    if (typeof window.gtag === 'function') send(...entry);
    else if (waiting.length < 20) waiting.push(entry);
  } catch {
    /* Analytics cannot block a visitor's journey. */
  }
}

export function flushWaitingEvents() {
  for (const entry of waiting.splice(0)) send(...entry);
}

export type ContactChannel = 'whatsapp' | 'email' | 'phone' | 'website';
export function contactChannel(href: string | undefined): ContactChannel | undefined {
  if (!href) return undefined;
  if (href.startsWith('https://wa.me/')) return 'whatsapp';
  if (href.startsWith('mailto:')) return 'email';
  if (href.startsWith('tel:')) return 'phone';
  return /^https?:/.test(href) ? 'website' : undefined;
}

/** WhatsApp presses are counted on their own. Each press is then either a product enquiry or a business contact, never both. */
export function trackContact(href: string | undefined, supplierId?: string, itemId?: string) {
  const channel = contactChannel(href);
  if (!channel) return;
  if (channel === 'whatsapp') trackEvent('whatsapp_click', { business_id: supplierId, item_id: itemId });
  if (itemId && channel !== 'website') trackEvent('product_enquiry', { channel, business_id: supplierId, item_id: itemId });
  else trackEvent('contact_business', { channel, business_id: supplierId });
}
