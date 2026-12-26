import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import type { HomeSection } from '@/lib/homeListings';
import ListingGrid from './ListingGrid';

export default function HomeListings({ section, tone }: { section: HomeSection; tone: 'dark' | 'light' }) {
  const heading = 'home-' + section.id;
  return <section className="fpl-home-section" data-tone={tone} data-home-section={section.id} aria-labelledby={heading}>
    <div className="fpl-home-head">
      <h2 id={heading}>{section.title}</h2>
      <Link href={section.href}>{section.linkLabel} <ArrowUpRight size={16} aria-hidden="true" /></Link>
      {section.note && <p>{section.note}</p>}
    </div>
    <ListingGrid listings={section.listings} rail label={section.title} />
  </section>;
}
