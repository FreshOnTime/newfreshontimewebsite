'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, RefreshCw, Search } from 'lucide-react';
import { toast } from 'sonner';
import { ConfirmAction } from '@/components/account/ConfirmAction';
import { QueueFeedback, QueuePager } from '@/components/admin/QueueFeedback';
import { useAdminQueue } from '@/components/admin/useAdminQueue';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { authenticatedApiFetch } from '@/lib/api/authenticated-fetch';
import { formatMakerDate, formatMakerPrice } from '@/lib/makers';

const visibilityLabels = { public: 'Public', private: 'Business page is private', unpublished: 'Unpublished' } as const;

interface Listing {
  id: string;
  name: string;
  kind: string;
  description: string;
  price: string | null;
  published: boolean;
  updatedAt: string;
  visibility: keyof typeof visibilityLabels;
  publicUrl: string | null;
  business: { id: string; name: string };
}

export function ProductListingsPage({ business, initialVisibility }: { business: string; initialVisibility: string }) {
  const [search, setSearch] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [visibility, setVisibility] = useState(initialVisibility);
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<Listing | null>(null);
  const [saving, setSaving] = useState(false);
  const [writeError, setWriteError] = useState('');

  const params = new URLSearchParams({ page: String(page) });
  if (business) params.set('business', business);
  if (appliedSearch) params.set('search', appliedSearch);
  if (visibility) params.set('visibility', visibility);
  const queue = useAdminQueue<Listing>(`/api/admin/product-listings?${params}`, 'items');

  async function hideListing() {
    if (!selected || saving) return;
    setSaving(true);
    setWriteError('');
    try {
      const response = await authenticatedApiFetch('/api/admin/product-listings', {
        method: 'PATCH',
        body: JSON.stringify({ id: selected.id, updatedAt: selected.updatedAt }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) {
        if (response.status === 404 || response.status === 409) queue.reload();
        throw new Error(data?.error || 'Unable to unpublish the listing.');
      }
      toast.success('Listing unpublished');
      setSelected(null);
      queue.reload();
    } catch (error) {
      setWriteError(error instanceof Error ? error.message : 'Unable to unpublish the listing.');
    } finally {
      setSaving(false);
    }
  }

  return <div className="space-y-6">
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-3xl font-normal text-foreground">Product listings</h1>
        <p className="mt-2 text-muted-foreground">Review products, menu items and gifts added through Business Studio.</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" asChild><Link href="/admin/suppliers">Business directory</Link></Button>
        <Button variant="outline" onClick={queue.reload} disabled={queue.loading}><RefreshCw size={16} aria-hidden="true" /> Refresh</Button>
      </div>
    </header>

    <section className="fp-workspace-surface space-y-4" aria-label="Listing filters">
      {business && <p className="text-sm">
        Showing one business{queue.items[0] ? <strong> · {queue.items[0].business.name}</strong> : ''}.{' '}
        <Link href="/admin/product-listings" className="font-semibold text-brand-green underline">Show all businesses</Link>
      </p>}
      <form className="flex flex-wrap items-end gap-3" onSubmit={event => {
        event.preventDefault();
        setAppliedSearch(search.trim());
        setPage(1);
      }}>
        <label className="grid w-full gap-1.5 text-sm font-medium sm:w-auto sm:min-w-64">
          Search listings
          <Input type="search" value={search} maxLength={120} onChange={event => setSearch(event.target.value)} placeholder="Product or business name" />
        </label>
        <Button type="submit"><Search size={16} aria-hidden="true" /> Search</Button>
        <label className="grid gap-1.5 text-sm font-medium">
          Visibility
          <select className="h-10 rounded-md border bg-background px-3" value={visibility} onChange={event => {
            setVisibility(event.target.value);
            setPage(1);
          }}>
            <option value="">All listings</option>
            {Object.entries(visibilityLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
      </form>
    </section>

    <QueueFeedback loading={queue.loading} error={queue.error} retry={queue.reload} />
    {!queue.loading && !queue.error && <section aria-label="Business product listings" className="space-y-3">
      <p role="status" className="text-sm text-muted-foreground">{queue.total} {queue.total === 1 ? 'listing' : 'listings'}</p>
      {queue.items.length === 0 && <p className="fp-workspace-surface">No listings match these filters.</p>}
      {queue.items.map(item => <article key={item.id} className="fp-workspace-surface space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-lg font-semibold text-foreground">{item.name}</h2>
            <Link href={`/admin/supplier-applications?business=${encodeURIComponent(item.business.id)}`} className="text-sm font-semibold text-brand-green underline">{item.business.name}</Link>
          </div>
          <Badge variant={item.visibility === 'public' ? 'secondary' : 'outline'}>{visibilityLabels[item.visibility]}</Badge>
        </div>
        <p className="text-sm text-muted-foreground">{item.kind} · {item.price === null ? 'No price listed' : formatMakerPrice(item.price)} · Updated {formatMakerDate(item.updatedAt)}</p>
        {item.description && <details className="text-sm"><summary className="cursor-pointer font-medium">Description</summary><p className="mt-2 whitespace-pre-wrap text-muted-foreground">{item.description}</p></details>}
        {item.published && <div className="flex flex-wrap gap-2">
          {item.publicUrl && <Button variant="outline" asChild><Link href={item.publicUrl}>View public listing <ArrowUpRight size={16} aria-hidden="true" /></Link></Button>}
          {item.published && <Button variant="outline" onClick={() => { setWriteError(''); setSelected(item); }} aria-label={`Unpublish ${item.name}`}>Unpublish</Button>}
        </div>}
      </article>)}
      {(page > 1 || queue.pages > 1) && <QueuePager page={page} pages={queue.pages} change={setPage} />}
    </section>}

    <ConfirmAction
      open={!!selected}
      onOpenChange={open => { if (!open) setSelected(null); }}
      title={`Unpublish ${selected?.name || 'listing'}?`}
      description="The listing will be hidden from the public. The business owner can edit and republish it in Business Studio."
      label="Unpublish listing"
      busy={saving}
      error={writeError}
      onConfirm={() => { void hideListing(); }}
    />
  </div>;
}
