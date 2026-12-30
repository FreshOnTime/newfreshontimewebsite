import Image from 'next/image';
import BusinessMedia from '@/components/makers/BusinessMedia';
import { listingArt } from '@/lib/listingArt';
import type { ListingView } from '@/lib/listingView';
import CategoryArt, { artWords } from './CategoryArt';

/**
 * The cover of a listing: the business's own photograph, or category artwork that is
 * labelled so it is never mistaken for one. The line illustration sits underneath owner
 * photographs, so one that fails to load leaves artwork rather than a broken image.
 */
export default function ListingMedia({ listing, sizes, priority, photo }: { listing: ListingView; sizes: string; priority?: boolean; photo?: string }) {
  if (listing.nameOnly) return <span className="fp-listing-placeholder">{listing.name}</span>;
  const own = listingArt(listing.id, listing.art);
  const art = photo ? { ...own, photo } : own;
  return <>
    {(listing.cover || !art.photo) && <CategoryArt category={art.category} layout={art.layout} />}
    {listing.cover
      ? <BusinessMedia src={listing.cover} alt="" className="fpl-photo" priority={priority} />
      : art.photo
        ? <><Image className="fpl-photo" src={art.photo} alt="" fill sizes={sizes} preload={priority} /><span className="fpl-illustrative">Illustrative image</span></>
        : <span className="fpl-art-word" aria-hidden="true">{artWords[art.category]}</span>}
  </>;
}
