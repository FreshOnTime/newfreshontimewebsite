import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import type { ListingView } from '@/lib/listingView';
import ListingGrid from './ListingGrid';

export default function RelatedListings({ title, listings, href, linkLabel }: {
  title: string; listings: ListingView[]; href: string; linkLabel: string;
}) {
  if (!listings.length) return null;
  return <section className="fpl-related fp26-guide-section">
    <div className="fpl-home-head"><h2>{title}</h2><Link href={href}>{linkLabel} <ArrowUpRight size={16} aria-hidden="true" /></Link></div>
    <ListingGrid listings={listings} rail label={title} />
  </section>;
}
