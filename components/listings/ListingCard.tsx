import Link from 'next/link';
import { ArrowUpRight, BadgeCheck, CalendarDays, MapPin, MessageCircle, ShoppingBag, Store } from 'lucide-react';
import BusinessMedia from '@/components/makers/BusinessMedia';
import { SavePick } from '@/components/makers/SavedPicks';
import type { ListingView } from '@/lib/listingView';
import ListingMedia from './ListingMedia';

export const cardSizes = '(max-width:559px) 100vw, (max-width:899px) 50vw, (max-width:1199px) 33vw, 340px';

const optionLabels = {
  orders: { label: 'Orders', icon: ShoppingBag },
  bookings: { label: 'Bookings', icon: CalendarDays },
  questions: { label: 'Questions', icon: MessageCircle },
} as const;

export function ListingStatus({ claimed }: { claimed: boolean }) {
  return <span className="fpl-status" data-claimed={claimed}>
    {claimed ? <BadgeCheck size={14} aria-hidden="true" /> : <Store size={14} aria-hidden="true" />}
    {claimed ? 'Owner-managed' : 'Independent listing'}
  </span>;
}

/**
 * One listing. The name is the only link and stretches over the whole card, so the
 * card is clickable while the save button stays a separate control.
 */
export default function ListingCard({ listing, heading: Heading = 'h3', priority, photo }: {
  listing: ListingView; heading?: 'h2' | 'h3'; priority?: boolean;
  /** The illustrative photograph its group chose, so that neighbours differ. */
  photo?: string;
}) {
  const { id, href, name, categoryLabel, location, description, logo, cover, claimed, options, tags } = listing;
  return <article className="fpl-card" data-claimed={claimed}>
    <div className="fpl-card-media">
      <ListingMedia listing={listing} sizes={cardSizes} priority={priority} photo={photo} />
      <ListingStatus claimed={claimed} />
      {logo && <BusinessMedia src={logo} alt="" className={cover ? 'fpl-card-logo' : 'fpl-card-logo fpl-card-logo-large'} />}
    </div>
    <div className="fpl-card-save"><SavePick href={href} title={name} kind={claimed ? categoryLabel : 'Business'} className="fpl-save" /></div>
    <div className="fpl-card-body">
      <p className="fp-listing-kind">{categoryLabel}</p>
      <Heading className="fpl-card-name">
        <Link className="fpl-card-link" href={href} data-track="select_business" data-track-business={id} data-track-category={categoryLabel}>{name}</Link>
      </Heading>
      <p className="fpl-card-location"><MapPin size={15} aria-hidden="true" />{location || 'Sri Lanka'}</p>
      {description && <p className="fpl-card-description">{description}</p>}
      {tags.length > 0 && <ul className="fpl-tags" aria-label="Specialities">
        {tags.slice(0, 2).map(tag => <li key={tag}>{tag}</li>)}
        {tags.length > 2 && <li>+{tags.length - 2}<span className="sr-only"> more</span></li>}
      </ul>}
      <div className="fpl-card-footer">
        {options.length > 0 && <ul className="fpl-card-options" aria-label="Available on WhatsApp">
          {options.map(option => { const { label, icon: Icon } = optionLabels[option]; return <li key={option}><Icon size={15} aria-hidden="true" />{label}</li>; })}
        </ul>}
        <span className="fpl-card-action" aria-hidden="true">View business <ArrowUpRight size={16} /></span>
      </div>
    </div>
  </article>;
}
