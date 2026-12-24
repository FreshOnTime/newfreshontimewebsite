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
import { WorkspaceHero } from '@/components/workspace/WorkspaceContent';

const visibilityLabels = { public: 'Public', private: 'Business page is private', unpublished: 'Unpublished' } as const;

interface Listing {
  id: string;
  name: string;
  kind: string;
  description: string;
  price: string | null;
  published: boolean;
  moderationBlocked:boolean;
  updatedAt: string;
  visibility: keyof typeof visibilityLabels;
  publicUrl: string | null;
  business: { id: string; name: string };
}

export function ProductListingsPage({ business, initialVisibility }: { business: string; initialVisibility: string }) {
  const [businessId, setBusinessId] = useState(business);
  const [businessName, setBusinessName] = useState('');
  const [businessSearch, setBusinessSearch] = useState('');
  const [businessPage, setBusinessPage] = useState(1);
  const businessParams = new URLSearchParams({ page: String(businessPage), limit: '20', search: businessSearch.trim() });
  const businesses = useAdminQueue<{ _id: string; name: string }>(`/api/admin/suppliers?${businessParams}`, 'suppliers');
  const [search, setSearch] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [visibility, setVisibility] = useState(initialVisibility);
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<Listing | null>(null);
  const [saving, setSaving] = useState(false);
  const [writeError, setWriteError] = useState('');

  const params = new URLSearchParams({ page: String(page) });
  if (businessId) params.set('business', businessId);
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
        body: JSON.stringify({ id: selected.id, updatedAt: selected.updatedAt,action:selected.moderationBlocked?'restore':'restrict' }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) {
        if (response.status === 404 || response.status === 409) queue.reload();
        throw new Error(data?.error || 'Unable to unpublish the listing.');
      }
      toast.success(selected.moderationBlocked?'Restriction removed. Owner may republish.':'Listing restricted');
      setSelected(null);
      queue.reload();
    } catch (error) {
      setWriteError(error instanceof Error ? error.message : 'Unable to unpublish the listing.');
    } finally {
      setSaving(false);
    }
  }

  return <div className="ws-stack">
    <WorkspaceHero title="Product listings" description="Review products, menu items and gifts listed by FreshPick businesses." action={
      <>
        <Link href="/admin/suppliers" className="ws-button ws-button-primary">Business directory</Link>
        <button type="button" className="ws-button ws-button-outline" onClick={queue.reload} disabled={queue.loading}>
          <RefreshCw size={16} aria-hidden="true" /> Refresh
        </button>
      </>
    } />

    <section className="ws-panel space-y-4" aria-label="Listing filters">
      <div className="space-y-3">
        <label className="grid gap-1.5 text-sm font-medium">
          Find a business
          <Input type="search" value={businessSearch} maxLength={120} placeholder="Search business name" onChange={event => { setBusinessSearch(event.target.value); setBusinessPage(1); }} />
        </label>
        <label className="grid gap-1.5 text-sm font-medium">
          Select business
          <select className="min-h-11 rounded-md border bg-background px-3" value={businessId} onChange={event => {
            const id = event.target.value;
            setBusinessId(id);
            setBusinessName(businesses.items.find(item => item._id === id)?.name ?? '');
            setPage(1);
          }}>
            <option value="">All businesses</option>
            {businessId && !businesses.items.some(item => item._id === businessId) && <option value={businessId}>{businessName || queue.items.find(item => item.business.id === businessId)?.business.name || 'Selected business'}</option>}
            {businesses.items.map(item => <option key={item._id} value={item._id}>{item.name}</option>)}
          </select>
        </label>
        <QueueFeedback loading={businesses.loading} error={businesses.error} retry={businesses.reload} />
        {!businesses.loading && !businesses.error && businesses.items.length === 0 && <p className="text-sm text-muted-foreground">No businesses match your search.</p>}
        {!businesses.loading && !businesses.error && (businessPage > 1 || businesses.pages > 1) && <QueuePager label="Business pages" page={businessPage} pages={businesses.pages} change={setBusinessPage} />}
      </div>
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
          <select className="min-h-11 rounded-md border bg-background px-3" value={visibility} onChange={event => {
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
      {queue.items.length === 0 && <p className="ws-panel">No listings match these filters.</p>}
      <div className="ws-listing-grid">
      {queue.items.map(item => <article key={item.id} className="ws-panel space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="break-words text-lg font-semibold text-foreground">{item.name}</h2>
            <Link href={`/admin/supplier-applications?business=${encodeURIComponent(item.business.id)}`} className="text-sm font-semibold text-brand-green underline">{item.business.name}</Link>
          </div>
          <Badge variant={item.visibility === 'public' ? 'secondary' : 'outline'}>{item.moderationBlocked?'Restricted':visibilityLabels[item.visibility]}</Badge>
        </div>
        <p className="text-sm text-muted-foreground">{item.kind} · {item.price === null ? 'No price listed' : formatMakerPrice(item.price)} · Updated {formatMakerDate(item.updatedAt)}</p>
        {item.description && <details className="text-sm"><summary className="cursor-pointer font-medium">Description</summary><p className="mt-2 whitespace-pre-wrap text-muted-foreground">{item.description}</p></details>}
        {<div className="flex flex-wrap gap-2">
          {item.publicUrl && <Button variant="outline" asChild><Link href={item.publicUrl}>View public listing <ArrowUpRight size={16} aria-hidden="true" /></Link></Button>}
          <Button variant="outline" onClick={() => { setWriteError(''); setSelected(item); }} aria-label={`${item.moderationBlocked?'Restore publishing access':'Restrict listing'}: ${item.name}`}>{item.moderationBlocked?'Restore publishing access':'Restrict listing'}</Button>
        </div>}
      </article>)}
      </div>
      {(page > 1 || queue.pages > 1) && <QueuePager label="Listing pages" page={page} pages={queue.pages} change={setPage} />}
    </section>}

    <ConfirmAction
      open={!!selected}
      onOpenChange={open => { if (!open) setSelected(null); }}
      title={`${selected?.moderationBlocked?'Restore':'Restrict'} ${selected?.name || 'listing'}?`}
      description={selected?.moderationBlocked?"The listing stays private until the business owner republishes it.":"The listing becomes private and cannot be republished by its owner until FreshPick removes the restriction."}
      label={selected?.moderationBlocked?"Restore publishing access":"Restrict listing"}
      busy={saving}
      error={writeError}
      onConfirm={() => { void hideListing(); }}
    />
  </div>;
}
