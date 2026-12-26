'use client';

import { useEffect, useState, type ReactNode } from 'react';
import type { ListingView } from '@/lib/listingView';
import type { Pick } from '@/lib/savedDiscovery';
import CardSkeletons from './CardSkeletons';
import ListingCard from './ListingCard';

const businessPage = /^\/(?:places|makers)\/[a-z0-9-]+$/;
export const isBusinessPick = (pick: Pick) => businessPage.test(pick.href);

/**
 * Saved businesses as cards. One that is no longer public, or a failed lookup, falls
 * back to the plain saved entry, so nothing a visitor saved ever disappears.
 */
export default function SavedBusinesses({ picks, entry, actions }: {
  picks: Pick[]; entry: (pick: Pick) => ReactNode; actions: (pick: Pick) => ReactNode;
}) {
  const hrefs = picks.map(pick => pick.href).slice(0, 100);
  const key = hrefs.join(' ');
  const [cards, setCards] = useState<Record<string, ListingView>>();
  useEffect(() => {
    if (!key) return;
    const controller = new AbortController();
    fetch('/api/discovery/cards', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ hrefs: key.split(' ') }), signal: controller.signal })
      .then(async response => { if (!response.ok) throw new Error(String(response.status)); return response.json() as Promise<{ cards: ListingView[] }>; })
      .then(data => setCards(Object.fromEntries(data.cards.map(card => [card.href, card]))))
      .catch(error => { if (!controller.signal.aborted) { console.error('Saved business cards', error); setCards({}); } });
    return () => controller.abort();
  }, [key]);

  if (!picks.length) return null;
  if (!cards) return <CardSkeletons count={Math.min(picks.length, 4)} />;
  const rest = picks.filter(pick => !cards[pick.href]);
  return <>
    <div className="fpl-grid">{picks.flatMap(pick => cards[pick.href] ? [<div key={pick.href} className="fpl-saved"><ListingCard listing={cards[pick.href]} />{actions(pick)}</div>] : [])}</div>
    {rest.length > 0 && <div className="fp-saved-list">{rest.map(entry)}</div>}
  </>;
}
