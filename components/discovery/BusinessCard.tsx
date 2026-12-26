import ListingCard from '@/components/listings/ListingCard';
import { supplierListing, type SupplierListing } from '@/lib/listingView';

/** A card for an owner-managed business page. */
export function BusinessCard({ business, labels, fallback }: {
  business: Omit<SupplierListing, 'id'> & { id?: string };
  labels?: string[];
  /** A product photograph of the same business, used when it has no cover. */
  fallback?: string | null;
}) {
  const listing = supplierListing({ ...business, id: business.id ?? business.makerHandle ?? business.name }, fallback);
  if (!listing) return null;
  return <ListingCard listing={labels ? { ...listing, tags: labels } : listing} />;
}
