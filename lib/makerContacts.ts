import { officialHttps } from './businessTypes';
import { businessEnquiry, emailHref, productEnquiry, whatsAppHref } from './enquiry';

type BusinessContacts = {
  makerWhatsApp?: string | null;
  businessPublicEmail?: string | null;
  businessPublicPhone?: string | null;
  businessWebsite?: string | null;
  businessInstagram?: string | null;
  businessFacebook?: string | null;
  businessTikTok?: string | null;
};
type ItemContacts = {
  contactWhatsApp?: string | null;
  contactEmail?: string | null;
  contactPhone?: string | null;
  contactWebsite?: string | null;
  purchaseUrl?: string | null;
  price?: number | string | {toString():string} | null;
};
export function publicEmail(value?: string | null) {
  const email = value?.trim();
  return email && /^[A-Za-z0-9.!#$%&'*+/=^_`{|}~-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(email) && !/[\r\n]/.test(email) ? email : undefined;
}
export function publicPhone(value?: string | null) {
  return value && /^\+[1-9]\d{7,14}$/.test(value) ? value : undefined;
}
export function resolveMakerContacts(business: BusinessContacts, item: ItemContacts = {}) {
  return {
    whatsapp: publicPhone(item.contactWhatsApp) || publicPhone(business.makerWhatsApp),
    email: publicEmail(item.contactEmail) || publicEmail(business.businessPublicEmail),
    phone: publicPhone(item.contactPhone) || publicPhone(business.businessPublicPhone),
    website: officialHttps(item.contactWebsite) || officialHttps(business.businessWebsite),
    instagram: officialHttps(business.businessInstagram,'instagram.com'),
    facebook: officialHttps(business.businessFacebook,'facebook.com'),
    tiktok: officialHttps(business.businessTikTok,'tiktok.com'),
    purchase: officialHttps(item.purchaseUrl),
  };
}
/** Pass an item for a product enquiry. Without one, the message is about the business. */
export function makerContactLinks(business: BusinessContacts, title: string, path: string, item?: ItemContacts) {
  const contact = resolveMakerContacts(business, item);
  const message = item ? productEnquiry([{ name: title, quantity: 1, unitPrice: item.price }], path) : businessEnquiry(path);
  return {
    ...contact,
    whatsappHref: whatsAppHref(contact.whatsapp, message),
    emailHref: contact.email ? emailHref(contact.email, title, message) : undefined,
    phoneHref: contact.phone ? 'tel:'+contact.phone : undefined,
  };
}
