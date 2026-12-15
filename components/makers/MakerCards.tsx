import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { formatMakerDate, formatMakerPrice, makerItemPath, makerWhatsAppLink } from '@/lib/makers';

type Money = number | string | { toString(): string };

export {MakerPhoto} from './MakerPhoto';
import {MakerPhoto} from './MakerPhoto';

export function MakerItemCard({ handle, item, makerName, makerTown, menuItem=false }: {
  handle: string | null;
  makerName?: string;
  makerTown?: string | null;
  menuItem?:boolean;
  item: { slug: string; name: string; kind: string; image: string | null; price: Money | null; madeToOrder: boolean };
}) {
  return <Link href={makerItemPath(handle, item.slug)} className="fp-item-card group block overflow-hidden rounded-md border border-[#e4e4e7] bg-white text-[#090909] hover:border-[#a1a1aa]">
    <div className="journal-card-media"><MakerPhoto image={item.image} name={item.name} /></div>
    <div className="space-y-2 p-4">
      <p className="text-xs font-semibold text-muted-foreground">{menuItem?'Menu item':item.kind}{!menuItem&&item.madeToOrder ? ' · Made to order' : ''}</p>
      <h3 className="mt-1 flex items-center justify-between gap-3 font-serif text-xl text-[#090909]">
        {item.name}
      </h3>
      {makerName && <p className="journal-card-origin">{makerName}{makerTown ? ` · ${makerTown}` : ""}</p>}
      <p className="mt-1 font-semibold text-[#090909]">{item.price != null ? formatMakerPrice(item.price) : "Enquire for price"}</p><span className="inline-flex min-h-11 items-center gap-2 rounded-sm bg-[#B9ED93] px-4 text-sm font-semibold text-[#152019]">View {menuItem?"menu item":"product"} <ArrowUpRight size={15} aria-hidden="true"/></span>
    </div>
  </Link>;
}

export function BatchDetails({ batch, itemName, phone, itemPath }: {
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
    {link && <a href={link} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-brand-action px-4 font-semibold text-brand-action-ink hover:bg-brand-action-hover">
      Ask about this batch <ArrowUpRight size={15} aria-hidden="true" />
    </a>}
  </div>;
}
