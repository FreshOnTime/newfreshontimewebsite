import Link from 'next/link';
import { ArrowUpRight, MapPin } from 'lucide-react';
import BusinessMedia from '@/components/makers/BusinessMedia';
import { businessTypeLabel } from '@/lib/businessTypes';
import { businessMediaSource } from '@/lib/businessMedia';

type Profile = {
  id?: string;
  name: string;
  makerHandle: string | null;
  makerBio: string | null;
  makerTown: string | null;
  businessType: string | null;
  businessCover: unknown;
  businessLogo: unknown;
};

export function BusinessCard({ business, labels, fallback }: {
  business: Profile;
  labels?: string[];
  fallback?: string | null;
}) {
  const { name, makerHandle, makerTown, makerBio, businessType, businessLogo, businessCover } = business;
  if (!makerHandle) return null;
  const nameOnly = makerHandle === 'meals-on-vehicles';
  const cover = businessMediaSource(businessCover) || businessMediaSource(fallback);
  return (
    <Link className="fp-listing" data-track="select_business" data-track-business={business.id} data-track-category={businessType || undefined} href={'/makers/' + makerHandle}>
      <div className="fp-listing-media" aria-hidden="true">
        {nameOnly ? <span className="fp-listing-placeholder">{name}</span> : <>
          <span>{name.trim().slice(0, 1).toUpperCase()}</span>
          <BusinessMedia src={cover || businessLogo} alt="" className={cover ? 'fp-cover' : 'fp-logo'} />
          {cover && <BusinessMedia src={businessLogo} alt="" className="fp-badge" />}
        </>}
      </div>
      <div className="fp-listing-body">
        <p className="fp-listing-kind">{businessTypeLabel(businessType)}</p>
        <h3 className="line-clamp-2">{name}</h3>
        {makerTown && <p className="fp-listing-town"><MapPin size={16} aria-hidden="true" />{makerTown}</p>}
        {!!labels?.length && <p className="line-clamp-1">{labels.join(' · ')}</p>}
        {makerBio && <p className="line-clamp-2">{makerBio}</p>}
        <span className="fp-listing-action">View business <ArrowUpRight size={17} aria-hidden="true" /></span>
      </div>
    </Link>
  );
}
