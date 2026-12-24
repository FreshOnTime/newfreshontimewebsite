'use client';

import { useId, useState, useTransition, type FormEvent, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight, SlidersHorizontal } from 'lucide-react';

/**
 * Progressive enhancement around a plain GET form. Without JavaScript the browser
 * submits normally; with it we drop empty fields from the URL and show progress.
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
  const [pending, startTransition] = useTransition();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const query = new URLSearchParams();
    for (const [name, value] of new FormData(event.currentTarget)) {
      if (typeof value === 'string' && value.trim()) query.set(name, value.trim());
    }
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
    <button type="button" className="fp-finder-toggle" aria-expanded={open} aria-controls={panel} onClick={() => setOpen(value => !value)}>
      <SlidersHorizontal size={18} aria-hidden="true" /> {open ? 'Hide filters' : 'Filters and sorting'}
      {activeFilters > 0 && <span className="fp-finder-count">{activeFilters}<span className="sr-only"> active</span></span>}
    </button>
    <div id={panel} className="fp-finder-panel" data-open={open}>{filters}</div>
  </form>;
}
