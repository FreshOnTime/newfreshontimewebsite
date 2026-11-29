'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { ArrowUpRight, RefreshCw, Search } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { formatMakerDate, formatMakerPrice } from '@/lib/makers';
import { QueueFeedback, QueuePager } from './QueueFeedback';
import { useAdminQueue } from './useAdminQueue';

const visibilityLabels = {
  public: 'Public',
  hidden: 'Hidden by owner',
  private_business: 'Business page private',
};

type Listing = {
  id: string;
  name: string;
  description: string;
  kind: string;
  price: string | null;
  updatedAt: string;
  visibility: keyof typeof visibilityLabels;
  business: { id: string; name: string };
  publicPath: string | null;
};

export default function BusinessListings({ businessId, initialVisibility }: {
  businessId?: string;
  initialVisibility: 'all' | 'public' | 'hidden';
}) {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [input, setInput] = useState('');
  const [visibility, setVisibility] = useState<string>(initialVisibility);
  const params = new URLSearchParams({ page: String(page), visibility, search, ...(businessId ? { business: businessId } : {}) });
  const queue = useAdminQueue<Listing>(`/api/admin/business-listings?${params}`, 'listings');

  function applySearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSearch(input.trim());
    setPage(1);
  }

  return (
    <div className="max-w-6xl space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold">Business listings</h1>
          <p className="mt-2 text-muted-foreground">See the products, menu items and gifts owners list in Business Studio.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" asChild><Link href="/admin/products">Store products</Link></Button>
          <Button variant="outline" onClick={queue.reload} disabled={queue.loading}>
            <RefreshCw size={16} className="mr-2" aria-hidden="true" /> Refresh
          </Button>
        </div>
      </header>

      {businessId && <p className="text-sm">Filtered to one business. <Link href="/admin/business-listings" className="font-semibold text-brand-green underline">View all businesses</Link></p>}
      <form onSubmit={applySearch} className="flex flex-col gap-3 rounded-xl border bg-background p-4 sm:flex-row sm:flex-wrap sm:items-end">
        <label className="grid min-w-0 flex-1 gap-1 text-sm font-medium">
          Listing or business name
          <Input type="search" value={input} maxLength={120} onChange={event => setInput(event.target.value)} className="h-11" />
        </label>
        <label className="grid gap-1 text-sm font-medium">
          Visibility
          <select className="h-11 rounded-md border border-input bg-background px-3" value={visibility} onChange={event => {
            setVisibility(event.target.value);
            setPage(1);
          }}>
            <option value="all">All listings</option>
            <option value="public">Public</option>
            <option value="hidden">Not public</option>
          </select>
        </label>
        <Button type="submit" className="min-h-11"><Search size={16} className="mr-2" aria-hidden="true" /> Search</Button>
      </form>

      <QueueFeedback loading={queue.loading} error={queue.error} retry={queue.reload} />
      {!queue.loading && !queue.error && (
        <section aria-label="Listing results" className="space-y-3">
          <p role="status" className="text-sm text-muted-foreground">{queue.total} {queue.total === 1 ? 'listing' : 'listings'}</p>
          {queue.items.length === 0 && (
            <p className="rounded-lg border bg-background p-5">
              {search || visibility !== 'all' ? 'No listings match these filters.' : 'No businesses have added listings yet.'}
            </p>
          )}
          {queue.items.map(item => (
            <article key={item.id} className="min-w-0 rounded-xl border bg-background p-4 sm:p-5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <h2 className="min-w-0 break-words text-lg font-semibold">{item.name}</h2>
                <Badge variant={item.visibility === 'public' ? 'secondary' : 'outline'}>{visibilityLabels[item.visibility]}</Badge>
              </div>
              <p className="mt-1 break-words text-sm text-muted-foreground">{item.business.name} · {item.kind} · {item.price === null ? 'Price on enquiry' : formatMakerPrice(item.price)}</p>
              <details className="mt-3 break-words text-sm">
                <summary className="cursor-pointer font-medium">Listing details</summary>
                <p className="mt-2 whitespace-pre-wrap">{item.description}</p>
                <p className="mt-2 text-muted-foreground">Updated {formatMakerDate(item.updatedAt)}</p>
              </details>
              <div className="mt-2 flex flex-wrap gap-x-5">
                <Link href={`/admin/supplier-applications?business=${encodeURIComponent(item.business.id)}`} className="inline-flex min-h-11 items-center text-sm font-semibold text-brand-green underline">Business record</Link>
                {item.publicPath && <Link href={item.publicPath} className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-brand-green underline">View public listing <ArrowUpRight size={14} aria-hidden="true" /></Link>}
              </div>
            </article>
          ))}
          {queue.pages > 1 && <QueuePager page={page} pages={queue.pages} change={setPage} />}
        </section>
      )}
    </div>
  );
}
