import { availabilityLabel } from '@/lib/listingAvailability';
import Link from 'next/link';
import { TrackedContact } from '@/components/discovery/DiscoveryTracking';
import { ArrowUpRight } from 'lucide-react';
import { formatMakerDate, formatMakerPrice, makerItemPath, makerWhatsAppLink } from '@/lib/makers';

type Money = number | string | { toString(): string };

export {MakerPhoto} from './MakerPhoto';
import {MakerPhoto} from './MakerPhoto';
import {photoCreditLabel,splitPhotoCredit} from '@/lib/photoCredit';

export function MakerItemCard({ handle, item, makerName, makerTown, menuItem=false }: {
  handle: string | null;
  makerName?: string;
  makerTown?: string | null;
  menuItem?:boolean;
  item: { id?: string; availabilityConfirmedAt?: Date | string | null; slug: string; name: string; kind: string; image: string | null; price: Money | null; madeToOrder: boolean; description?: string };
}) {
  const credit = item.image ? splitPhotoCredit(item.description || '').credit : undefined;
  return <Link href={makerItemPath(handle, item.slug)} className="fp-listing" data-track="select_item" data-track-item={item.id} data-track-category={item.kind}>
    <div className="fp-listing-media"><MakerPhoto image={item.image} name={item.name} />{credit && <small className="fp-photo-credit">{photoCreditLabel(credit)}</small>}</div>
    <div className="fp-listing-body">
      <p className="fp-listing-kind">{menuItem ? 'Menu item' : item.kind}{!menuItem && item.madeToOrder ? ' · Made to order' : ''}</p>
      <h3 className="line-clamp-2">{item.name}</h3>
      {makerName && <p className="line-clamp-1">{makerName}{makerTown ? ' · ' + makerTown : ''}</p>}
      {item.availabilityConfirmedAt && <p className="text-sm">{availabilityLabel(item.availabilityConfirmedAt)}</p>}
      <div className="fp-listing-bottom">
        <strong>{item.price != null ? formatMakerPrice(item.price) : 'Enquire for price'}</strong>
        <span className="fp-listing-action">View {menuItem ? 'menu item' : 'product'} <ArrowUpRight size={16} aria-hidden="true" /></span>
      </div>
    </div>
  </Link>;
}

export function BatchDetails({ batch, itemName, phone, itemPath, supplierId, itemId }: {
  supplierId?: string;
  itemId?: string;
  batch: { note: string; price: Money; cutoff: Date; readyAt: Date };
  itemName: string;
  phone: string | null;
  itemPath?: string;
}) {
  const link = makerWhatsAppLink(phone, itemName, batch, itemPath);
  return <div className="space-y-3 text-sm">
    <div>
      <p className="font-semibold text-brand-green">{formatMakerPrice(batch.price)}</p>
      <p className="mt-1 text-muted-foreground">Ready {formatMakerDate(batch.readyAt)} · Preorder by {formatMakerDate(batch.cutoff)}</p>
    </div>
    {batch.note && <p className="whitespace-pre-wrap break-words">{batch.note}</p>}
    {link && <TrackedContact supplierId={supplierId} itemId={itemId} href={link} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-brand-action px-4 font-semibold text-brand-action-ink hover:bg-brand-action-hover">
      Ask about this batch <ArrowUpRight size={15} aria-hidden="true" />
    </TrackedContact>}
  </div>;
}
