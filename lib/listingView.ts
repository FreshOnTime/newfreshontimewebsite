/**
 * One shape for every listing card and profile hero, whether the page is run by
 * its owner (a supplier) or is an independent listing (a discovery prospect).
 * Only public facts go in: the WhatsApp number itself never leaves the server.
 */
import { businessMediaSource } from './businessMedia';
import { specialtyLabel } from './businessSpecialties';
import { businessTypeLabel } from './businessTypes';
import { publicPhone } from './makerContacts';
import { artCategory, type ArtCategory } from './listingArt';
import { knownRequestOptions, type RequestOption } from './requestOptions';

export type ListingView = {
  /** Supplier or listing ID. Also picks the fallback artwork. */
  id: string;
  href: string;
  name: string;
  categoryLabel: string;
  art: ArtCategory;
  location: string | null;
  description: string | null;
  /** The business's own photograph. Never set to a category illustration. */
  cover: string | null;
  logo: string | null;
  claimed: boolean;
  options: RequestOption[];
  tags: string[];
  /** Shows the business name in place of any image. */
  nameOnly?: boolean;
};

export type SupplierListing = {
  id: string; name: string; makerHandle: string | null; makerBio?: string | null; makerTown?: string | null;
  businessType?: string | null; businessCover?: unknown; businessLogo?: unknown; makerWhatsApp?: string | null;
  requestOptions?: string[] | null; businessSpecialties?: string[] | null; businessOfferingLabels?: string[] | null;
};

export type ProspectListing = {
  id: string; name: string; category: string; area?: string | null; products?: string | null;
  whatsapp?: string | null; requestOptions?: string[] | null;
};

const options = (number: string | null | undefined, chosen: string[] | null | undefined) =>
  publicPhone(number) ? knownRequestOptions(chosen) : [];

/** `fallbackPhoto` is another of the business's own photographs, such as a product picture. */
export function supplierListing(supplier: SupplierListing, fallbackPhoto?: string | null): ListingView | null {
  if (!supplier.makerHandle) return null;
  // This business asked for its name to stand in for every image.
  const nameOnly = supplier.makerHandle === 'meals-on-vehicles';
  return {
    id: supplier.id ?? supplier.makerHandle,
    href: '/makers/' + supplier.makerHandle,
    name: supplier.name,
    categoryLabel: businessTypeLabel(supplier.businessType),
    art: artCategory({ name: supplier.name, businessType: supplier.businessType, description: supplier.makerBio }),
    location: supplier.makerTown || null,
    description: supplier.makerBio || null,
    cover: nameOnly ? null : businessMediaSource(supplier.businessCover) || businessMediaSource(fallbackPhoto) || null,
    logo: nameOnly ? null : businessMediaSource(supplier.businessLogo) || null,
    claimed: true,
    options: options(supplier.makerWhatsApp, supplier.requestOptions),
    tags: [...new Set([...(supplier.businessSpecialties ?? []).map(specialtyLabel), ...(supplier.businessOfferingLabels ?? [])])],
    ...(nameOnly ? { nameOnly } : {}),
  };
}

export function prospectListing(listing: ProspectListing): ListingView {
  return {
    id: listing.id,
    href: '/places/' + encodeURIComponent(listing.id),
    name: listing.name,
    categoryLabel: listing.category,
    art: artCategory({ name: listing.name, category: listing.category, description: listing.products }),
    location: listing.area || null,
    description: listing.products || null,
    cover: null,
    logo: null,
    claimed: false,
    options: options(listing.whatsapp, listing.requestOptions),
    tags: [],
  };
}
