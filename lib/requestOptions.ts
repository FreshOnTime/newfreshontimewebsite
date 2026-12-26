import { z } from 'zod';
import { parsePhoneNumberFromString } from 'libphonenumber-js';
import type { BusinessType } from './businessTypes';

/** The three WhatsApp buttons a business can turn on. */
export const requestOptionValues = ['orders', 'bookings', 'questions'] as const;
export type RequestOption = typeof requestOptionValues[number];
export const requestOptionLabels: Record<RequestOption, string> = { orders: 'Orders', bookings: 'Bookings', questions: 'Questions' };
export const requestTypes = ['order', 'booking', 'question'] as const;
export type RequestType = typeof requestTypes[number];
export const optionForType: Record<RequestType, RequestOption> = { order: 'orders', booking: 'bookings', question: 'questions' };
export const requestOptionsSchema = z.array(z.enum(requestOptionValues)).max(3).transform(values => requestOptionValues.filter(v => values.includes(v)));
export const maxNoticeHours = 720;

export function knownRequestOptions(values: readonly string[] | null | undefined): RequestOption[] {
  return requestOptionValues.filter(value => values?.includes(value));
}

/** "077 123 4567" becomes "+94771234567". Returns null for anything that is not a complete, valid number. */
export function whatsAppNumber(value: string | null | undefined): string | null {
  const raw = value?.trim() ?? '';
  if (!raw || raw.length > 32 || !/^\+?[\d\s().-]+$/.test(raw)) return null;
  const compact = raw.replace(/[\s().-]/g, '');
  const parsed = parsePhoneNumberFromString(/^94\d{9}$/.test(compact) ? '+' + compact : compact, 'LK');
  return parsed?.isValid() ? parsed.number : null;
}

export const coffeeShopCategories = ['Café', 'Café / mobile coffee'];
export const roasterCategory = 'Coffee';
const orderCategories = [...coffeeShopCategories, 'Bakery', 'Home bakery', 'Grazing / catering', 'Home catering', roasterCategory, 'Specialty food'];
const bookingCategories = ['Café', 'Restaurant'];

/** Suggested buttons for a listing category. The owner can change them. */
export function defaultRequestOptions(category: string): RequestOption[] {
  return requestOptionValues.filter(option =>
    option === 'questions' || (option === 'orders' ? orderCategories : bookingCategories).includes(category));
}

export function suggestedOptionsForType(type: string | null | undefined): RequestOption[] {
  return requestOptionValues.filter(option =>
    option === 'questions'
    || (option === 'orders' ? ['cafe', 'bakery', 'caterer', 'food_brand'] : ['cafe', 'restaurant']).includes(type ?? ''));
}

const categoryTypes: Record<string, BusinessType> = {
  'Restaurant': 'restaurant', 'Café': 'cafe', 'Café / mobile coffee': 'cafe', 'Bakery': 'bakery', 'Home bakery': 'bakery',
  'Home catering': 'caterer', 'Grazing / catering': 'caterer', 'Food truck': 'mobile_food', 'Pop-up': 'mobile_food',
  'Home kitchen': 'maker', 'Pantry goods': 'food_brand', 'Specialty food': 'food_brand', 'Craft beverage': 'food_brand',
  'Nut butter': 'food_brand', 'Chocolate': 'food_brand', 'Coffee': 'food_brand', 'Tea': 'food_brand',
  'Grocery': 'grocery', 'Produce': 'farm', 'Grower': 'farm', 'Dairy & eggs': 'farm',
};
export function businessTypeForCategory(category: string): BusinessType {
  return categoryTypes[category] ?? 'other';
}

/** Products a customer can put in an order. An item with its own WhatsApp number is ordered from that number instead. */
export function requestProducts(items: readonly { id: string; name: string; price: { toString(): string } | string | number | null; contactWhatsApp?: string | null }[], businessWhatsApp: string | null) {
  return items.filter(item => !item.contactWhatsApp || item.contactWhatsApp === businessWhatsApp)
    .map(item => ({ id: item.id, name: item.name, price: item.price === null ? null : item.price.toString() }));
}
