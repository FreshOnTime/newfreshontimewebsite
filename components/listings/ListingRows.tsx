import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import type { ListingView } from '@/lib/listingView';
import ListingCredits from './ListingCredits';
import ListingMedia from './ListingMedia';

/** Listings as a compact, ruled list: a small picture, the name, then what and where it is. */
export default function ListingRows({ listings }: { listings: ListingView[] }) {
  return <>
    <ul className="fpl-rows">
      {listings.map(listing => <li key={listing.id}>
        <div className="fpl-row-media"><ListingMedia listing={listing} sizes="96px" /></div>
        <div className="fpl-row-text">
          <h3><Link href={listing.href} data-track="select_business" data-track-business={listing.id} data-track-category={listing.categoryLabel}>{listing.name}</Link></h3>
          <p>{listing.categoryLabel}, {listing.location || 'Sri Lanka'}</p>
        </div>
        <ArrowUpRight size={20} aria-hidden="true" />
      </li>)}
    </ul>
    <ListingCredits ids={listings.map(listing => listing.id)} />
  </>;
}
