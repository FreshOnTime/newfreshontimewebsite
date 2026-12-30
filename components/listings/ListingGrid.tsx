import { spreadPhotos } from '@/lib/listingArt';
import type { ListingView } from '@/lib/listingView';
import ListingCard from './ListingCard';
import ListingCredits from './ListingCredits';

/** Cards in a responsive grid, or in a swipeable row with `rail`, with any map data attribution. */
export default function ListingGrid({ listings, rail, label, heading }: { listings: ListingView[]; rail?: boolean; label: string; heading?: 'h2' | 'h3' }) {
  if (!listings.length) return null;
  const photos = spreadPhotos(listings);
  const cards = listings.map((listing, i) => <ListingCard key={listing.id} listing={listing} heading={heading} photo={photos[i]} />);
  return <>
    {/* The row is focusable so that keyboard users can scroll it. */}
    {rail ? <div className="fpl-rail" role="group" aria-label={label} tabIndex={0}>{cards}</div> : <div className="fpl-grid">{cards}</div>}
    <ListingCredits ids={listings.map(listing => listing.id)} />
  </>;
}
