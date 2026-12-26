import Link from 'next/link';
import { CalendarDays, Camera, MessageCircle, ShoppingBag, SquarePen, UtensilsCrossed } from 'lucide-react';

/** Only what the owner dashboard really does. */
export const claimBenefits = [
  [SquarePen, 'Manage your business information'],
  [Camera, 'Add your logo and photographs'],
  [UtensilsCrossed, 'Showcase your products and menus'],
  [ShoppingBag, 'Turn on WhatsApp orders'],
  [CalendarDays, 'Accept booking requests'],
  [MessageCircle, 'Receive customer enquiries'],
] as const;

export default function ClaimBanner({ id, path }: { id: string; path: string }) {
  const claim = '/claim/listing/' + encodeURIComponent(id);
  return <section className="fpl-claim" aria-labelledby="claim-heading">
    <div>
      {/* Original FreshPick illustration: a shopfront and its key. */}
      <svg className="fpl-claim-art" viewBox="0 0 72 72" aria-hidden="true" focusable="false">
        <path d="M10 32v30h34V32M6 62h42M9 30l5-18h26l5 18c0 8-12 8-12 0 0 8-12 8-12 0 0 8-12 8-12 0ZM20 62V46h14v16" />
        <circle cx="56" cy="18" r="9" /><path d="M56 27v26l5-4m-5-4 5-4" />
      </svg>
      <h2 id="claim-heading">Is this your business?</h2>
      <p>Take control of your FreshPick profile. Update your business information, showcase your products and start receiving customer enquiries.</p>
      <p className="text-sm">It is free to claim, and we check each claim before handing the page over.</p>
      <div className="fpl-claim-actions">
        <Link href={claim} className="fpl-button">Claim this business</Link>
        <Link href={'/contact?' + new URLSearchParams({ type: 'suggest', topic: 'food-tip', page: path })} className="fpl-claim-secondary">Suggest a correction</Link>
        <Link href={claim + '?action=remove'} className="fpl-claim-secondary">Request removal</Link>
      </div>
    </div>
    <ul className="fpl-claim-benefits" aria-label="What you can do after claiming">
      {claimBenefits.map(([Icon, text]) => <li key={text}><Icon size={20} aria-hidden="true" />{text}</li>)}
    </ul>
  </section>;
}
