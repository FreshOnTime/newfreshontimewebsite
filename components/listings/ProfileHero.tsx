import type { ReactNode } from 'react';
import { MapPin } from 'lucide-react';
import BusinessMedia from '@/components/makers/BusinessMedia';
import { listingArt } from '@/lib/listingArt';
import type { ListingView } from '@/lib/listingView';
import CategoryArt from './CategoryArt';
import ListingMedia from './ListingMedia';
import { ListingStatus } from './ListingCard';

export const initials = (name: string) => name.trim().split(/\s+/).slice(0, 2).map(word => Array.from(word)[0]).join('').toUpperCase();

/** The dark top of a business page: who they are on the left, their cover on the right. */
export default function ProfileHero({ listing, location, children }: {
  listing: ListingView; location?: string; children: ReactNode;
}) {
  const { name, logo, cover, claimed, categoryLabel } = listing;
  return <header className="fpl-hero fpl-profile-hero">
    <div className="fpl-hero-media">
      {cover && !listing.nameOnly ? <HeroCover listing={listing} /> : <ListingMedia listing={listing} sizes="(max-width:999px) 100vw, 660px" priority />}
    </div>
    <div className="fpl-profile-intro">
      <ListingStatus claimed={claimed} />
      <div className="fpl-identity">
        {logo ? <BusinessMedia src={logo} alt="" className="fpl-avatar fp-business-logo" /> : <span className="fpl-avatar" aria-hidden="true">{initials(name)}</span>}
        <p className="fpl-profile-category">{categoryLabel}</p>
      </div>
      <h1>{name}</h1>
      <p className="fpl-profile-location"><MapPin size={18} aria-hidden="true" />{location || listing.location || 'Sri Lanka'}</p>
      {children}
    </div>
  </header>;
}

/** An owner photograph, with the line artwork behind it in case it cannot load. */
function HeroCover({ listing }: { listing: ListingView }) {
  const art = listingArt(listing.id, listing.art);
  return <>
    <CategoryArt category={art.category} layout={art.layout} />
    <BusinessMedia src={listing.cover} alt="" className="fpl-photo fp-business-cover" priority />
  </>;
}
