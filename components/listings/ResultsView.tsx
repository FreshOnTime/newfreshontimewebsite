'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import { LayoutGrid, Rows3 } from 'lucide-react';
import CardSkeletons from './CardSkeletons';

/** Sent by the directory form while the next results are on their way. */
export const resultsPendingEvent = 'freshpick:results-pending';
const storageKey = 'freshpick:results-view';

/**
 * The result count, the grid or list toggle and the results themselves. The cards are
 * rendered on the server; without scripting this is simply a grid.
 */
export default function ResultsView({ summary, children, toggle = true }: { summary: ReactNode; children: ReactNode; toggle?: boolean }) {
  const [view, setView] = useState<'grid' | 'list'>('grid');
  const [pending, setPending] = useState(false);
  const pathname = usePathname();
  const query = useSearchParams().toString();

  useEffect(() => {
    try { if (localStorage.getItem(storageKey) === 'list') setView('list'); } catch { /* The grid is a fine default. */ }
    const listen = (event: Event) => setPending((event as CustomEvent<boolean>).detail);
    window.addEventListener(resultsPendingEvent, listen);
    return () => window.removeEventListener(resultsPendingEvent, listen);
  }, []);
  // New results have arrived.
  useEffect(() => setPending(false), [pathname, query]);

  function choose(next: 'grid' | 'list') {
    setView(next);
    try { localStorage.setItem(storageKey, next); } catch { /* The choice lasts for this page. */ }
  }

  return <div className="fpl-results" data-view={view} aria-busy={pending}>
    <div className="fpl-toolbar">
      {summary}
      {toggle && <div className="fpl-viewtoggle" role="group" aria-label="Result layout">
        <button type="button" aria-pressed={view === 'grid'} onClick={() => choose('grid')}><LayoutGrid size={17} aria-hidden="true" />Grid</button>
        <button type="button" aria-pressed={view === 'list'} onClick={() => choose('list')}><Rows3 size={17} aria-hidden="true" />List</button>
      </div>}
    </div>
    {pending && <CardSkeletons />}
    <div hidden={pending}>{children}</div>
  </div>;
}
