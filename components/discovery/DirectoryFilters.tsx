'use client';

import { useEffect, useId, useRef, useState, useTransition, type FormEvent, type KeyboardEvent, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { trackEvent } from '@/lib/analytics';
import { ArrowRight, SlidersHorizontal } from 'lucide-react';
import { resultsPendingEvent } from '@/components/listings/ResultsView';

const phone = '(max-width: 767px)';

/**
 * Progressive enhancement around a plain GET form. Without JavaScript the browser
 * submits normally; with it we drop empty fields from the URL, show progress and, on
 * phones, open the extra filters as a bottom sheet.
 */
export default function DirectoryFilters({ path, className, search, filters, activeFilters }: {
  path: string;
  className: string;
  search: ReactNode;
  filters: ReactNode;
  activeFilters: number;
}) {
  const router = useRouter();
  const panel = useId();
  const [open, setOpen] = useState(activeFilters > 0);
  const [sheet, setSheet] = useState(false);
  const [pending, startTransition] = useTransition();
  const panelRef = useRef<HTMLDivElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  // Lets the results show placeholders while the next page is loading.
  useEffect(() => { window.dispatchEvent(new CustomEvent(resultsPendingEvent, { detail: pending })); }, [pending]);
  // A sheet must never cover the results just because a filter is already applied.
  useEffect(() => { if (window.matchMedia(phone).matches) setOpen(false); }, []);
  useEffect(() => { if (open && sheet) panelRef.current?.querySelector<HTMLElement>('select, input')?.focus({ preventScroll: true }); }, [open, sheet]);

  function close() {
    setOpen(false);
    toggle.current?.focus({ preventScroll: true });
  }

  function flip() {
    if (open) return close();
    setSheet(window.matchMedia(phone).matches);
    setOpen(true);
  }

  /** Keeps keyboard focus inside the open sheet. */
  function keys(event: KeyboardEvent) {
    if (!open || !sheet) return;
    if (event.key === 'Escape') { event.preventDefault(); return close(); }
    if (event.key !== 'Tab') return;
    const items = [...panelRef.current!.querySelectorAll<HTMLElement>('button, select, input')].filter(el => el.offsetParent !== null);
    const edge = event.shiftKey ? items[0] : items[items.length - 1];
    if (document.activeElement === edge) {
      event.preventDefault();
      (event.shiftKey ? items[items.length - 1] : items[0])?.focus();
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const query = new URLSearchParams();
    for (const [name, value] of new FormData(event.currentTarget)) {
      if (typeof value === 'string' && value.trim()) query.set(name, value.trim());
    }
    const before = new URLSearchParams(window.location.search);
    for (const name of ['type', 'specialty']) {
      const value = query.get(name);
      if (value && value !== before.get(name)) trackEvent('category_selected', { category: value });
    }
    const area = query.get('area');
    if (area && area !== before.get('area')) {
      // The field accepts typed text. Only names from the published town list are sent.
      const listed = [...event.currentTarget.querySelectorAll<HTMLOptionElement>('#directory-area-options option')].some(option => option.value === area);
      trackEvent('location_selected', { location: listed ? area : 'other' });
    }
    if (sheet) setOpen(false);
    const target = path + (query.size ? '?' + query.toString() : '') + '#discovery-results';
    startTransition(() => router.push(target));
  }

  return <form action={path + '#discovery-results'} method="get" role="search" onSubmit={submit} aria-busy={pending} className={className}>
    <div className="fp-finder-search">
      {search}
      <button className="fp26-action" type="submit" disabled={pending}>
        {pending ? 'Searching…' : 'Search'} <ArrowRight size={18} aria-hidden="true" />
      </button>
    </div>
    <button ref={toggle} type="button" className="fp-finder-toggle" aria-expanded={open} aria-controls={panel} onClick={flip}>
      <SlidersHorizontal size={18} aria-hidden="true" /> {open ? 'Hide filters' : <span>Filters<span className="max-sm:sr-only"> and sorting</span></span>}
      {activeFilters > 0 && <span className="fp-finder-count">{activeFilters}<span className="sr-only"> active</span></span>}
    </button>
    {open && sheet && <button type="button" className="fpl-sheet-backdrop" tabIndex={-1} aria-label="Close filters" onClick={close} />}
    <div ref={panelRef} id={panel} className="fp-finder-panel" data-open={open} data-sheet={sheet} onKeyDown={keys}
      {...(open && sheet ? { role: 'dialog', 'aria-modal': true, 'aria-label': 'Filters and sorting' } : {})}>
      {sheet && <div className="fpl-sheet-head">
        <button type="button" onClick={close}>Close</button>
        <button type="submit" disabled={pending}>Show results</button>
      </div>}
      {filters}
    </div>
  </form>;
}
