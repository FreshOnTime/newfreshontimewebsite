import Link from 'next/link';
import {ArrowUpRight,Store,MapPin} from 'lucide-react';
import BusinessMedia from '@/components/makers/BusinessMedia';
import {businessMediaSource} from '@/lib/businessMedia';
import {businessTypeLabel} from '@/lib/businessTypes';

export function DiscoveryCardMedia({name,cover,logo,shape='landscape'}:{name:string;cover?:unknown;logo?:unknown;shape?:'landscape'|'square'}){
 const coverUrl=businessMediaSource(cover),logoUrl=businessMediaSource(logo);
 return <div className="fp-premium-card-media" data-shape={shape} data-logo={!coverUrl&&!!logoUrl?'true':undefined}>
  <div className="fp-card-placeholder"><Store size={30} aria-hidden="true"/><span>{name}</span></div>
  {(coverUrl||logoUrl)&&<BusinessMedia src={coverUrl||logoUrl} alt="" className="fp-owner-card-image"/>}
 </div>;
}
export type CardBusiness={id:string;name:string;makerHandle:string|null;makerTown:string|null;makerBio:string|null;businessType:string|null;businessCover?:unknown;businessLogo?:unknown};
export default function PremiumBusinessCard({business,shape='landscape',offering}:{business:CardBusiness;shape?:'landscape'|'square';offering?:string}){
 const href=business.makerHandle?'/makers/'+business.makerHandle:'/makers';
 return <article className="fp26-index fp-premium-card" data-source="owner-managed">
  <DiscoveryCardMedia name={business.name} cover={business.businessCover} logo={business.businessLogo} shape={shape}/>
  <p className="fp26-label">{businessTypeLabel(business.businessType)}{business.makerTown?' · '+business.makerTown:''}</p>
  <h3><Link href={href}>{business.name}<ArrowUpRight size={16} aria-hidden="true"/></Link></h3>
  {business.makerTown&&<p className="fp26-location"><MapPin size={14} aria-hidden="true"/>{business.makerTown}</p>}
  {(offering||business.makerBio)&&<p className="line-clamp-2">{offering||business.makerBio}</p>}
  <span className="fp-source-pill" data-owner="true">Owner-managed</span>
  <Link href={href} className="fp26-textlink mt-3">View business portfolio <ArrowUpRight size={16} aria-hidden="true"/></Link>
 </article>;
}
