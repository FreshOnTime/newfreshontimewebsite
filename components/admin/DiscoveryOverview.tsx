'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight, BookOpen, Building2, ClipboardList, Globe2, Layers, Mail,
  MapPin, MessageSquare, Package, Radio, RefreshCw, Store, Users,
} from 'lucide-react';
import { readWorkspace } from '@/lib/api/workspace-read';
import { WorkspaceHero, WorkspaceLinkRow, WorkspaceMetric } from '@/components/workspace/WorkspaceContent';

type Data = { metrics: Record<string, number | null>; auth: { managedEnabled: boolean; legacyMailConfigured: boolean } };

const totals = [
  { key: 'publicBusinesses', label: 'Published business pages', href: '/admin/suppliers', icon: Store },
  { key: 'publicOfferings', label: 'Public product listings', href: '/admin/product-listings?visibility=public', icon: Package },
  { key: 'reviewedListings', label: 'Published independent listings', href: '/admin/discovery-prospects', icon: MapPin },
  { key: 'members', label: 'Active member accounts', href: '/admin/users', icon: Users },
];

const reviews = [
  { key: 'pendingApplications', label: 'Business applications', href: '/admin/supplier-applications', icon: Building2 },
  { key: 'pendingListings', label: 'Independent listings to review', href: '/admin/discovery-prospects', icon: MapPin },
  { key: 'openEnquiries', label: 'Open support requests', href: '/admin/enquiries', icon: MessageSquare },
  { key: 'pendingLive', label: 'Live vendor applications', href: '/admin/live-vendors', icon: Radio },
];

const publishing = [
  { key: 'publishedArticles', label: 'Journal articles', href: '/admin/blogs', icon: BookOpen },
  { key: 'publishedContent', label: 'Published atlas & guides', href: '/admin/discovery-content', icon: Layers },
  { key: 'draftContent', label: 'Atlas & guide drafts', href: '/admin/discovery-content', icon: ClipboardList },
];

const storefront = [
  { key: 'businesses', label: 'Total business records', href: '/admin/suppliers', icon: Store },
  { key: 'productListings', label: 'Total product listings', href: '/admin/product-listings', icon: Package },
  { key: 'activeLive', label: 'Active serving stops', href: '/admin/live-vendors', icon: Radio },
  { key: 'users', label: 'Total user accounts', href: '/admin/users', icon: Users },
];

export default function DiscoveryOverview() {
  const [data, setData] = useState<Data>();
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    readWorkspace<Data>('/api/admin/discovery-overview', controller.signal)
      .then(result => { if (!controller.signal.aborted) setData(result); })
      .catch((failure: Error) => { if (!controller.signal.aborted) setError(failure.message); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [version]);

  const count = (key: string) => {
    const value = data?.metrics[key];
    return typeof value === 'number' && !error
      ? value.toLocaleString('en-LK')
      : <span aria-label={loading ? 'Loading count' : 'Count unavailable'}>{loading ? '…' : '–'}</span>;
  };

  function refresh() {
    setLoading(true);
    setError('');
    setVersion(current => current + 1);
  }

  return (
    <div className="ws-stack">
      <WorkspaceHero title="Discovery control centre" description="Manage the food discovery ecosystem: businesses, listings, editorial content and support." action={
        <>
          <Link href="/admin/supplier-applications" className="ws-button ws-button-primary">Review applications <ArrowRight size={16} aria-hidden="true" /></Link>
          <button type="button" className="ws-button ws-button-outline" disabled={loading} onClick={refresh}>
            <RefreshCw size={15} className={loading ? 'animate-spin' : undefined} aria-hidden="true" /> Refresh overview
          </button>
        </>
      } />

      {error && <p className="ws-panel text-sm text-destructive" role="alert">{error} Use Refresh overview to try again.</p>}

      <section aria-label="Platform totals" className="ws-metrics" aria-busy={loading}>
        {totals.map(({ key, ...item }) => <WorkspaceMetric key={key} {...item} value={count(key)} />)}
      </section>

      <div className="ws-columns">
        <section className="ws-panel ws-panel-tint" aria-labelledby="review-title">
          <h2 id="review-title" className="ws-panel-title">Action required</h2>
          <div className="ws-rows">{reviews.map(({ key, ...item }) => <WorkspaceLinkRow key={key} {...item} value={count(key)} />)}</div>
        </section>
        <section className="ws-panel" aria-labelledby="publishing-title">
          <h2 id="publishing-title" className="ws-panel-title">Content management</h2>
          <div className="ws-rows">
            <WorkspaceLinkRow href="/admin/site-pages" label="Website pages" icon={Globe2} />
            {publishing.map(({ key, ...item }) => <WorkspaceLinkRow key={key} {...item} value={count(key)} />)}
          </div>
        </section>
        <section className="ws-panel" aria-labelledby="activity-title">
          <h2 id="activity-title" className="ws-panel-title">Platform records</h2>
          <div className="ws-rows">{storefront.map(({ key, ...item }) => <WorkspaceLinkRow key={key} {...item} value={count(key)} />)}</div>
        </section>
        <details className="ws-panel">
          <summary className="ws-panel-title cursor-pointer">Authentication health</summary>
          <dl className="divide-y divide-border">
            {[
              { key: 'managedAccounts', label: 'Supabase linked accounts' },
              { key: 'authMailWaiting', label: 'Authentication emails waiting' },
              { key: 'authMailFailed', label: 'Failed authentication emails' },
            ].map(({ key, label }) => <div key={key} className="flex items-center justify-between gap-3 py-3 text-sm">
              <dt className="flex items-center gap-2"><Mail size={15} aria-hidden="true" />{label}</dt><dd className="font-semibold">{count(key)}</dd>
            </div>)}
          </dl>
          {data && !error && <p className="ws-note mt-3">Supabase Auth {data.auth.managedEnabled ? 'enabled' : 'in compatibility mode'}. Legacy mail configuration {data.auth.legacyMailConfigured ? 'configured' : 'missing'}.</p>}
        </details>
      </div>
    </div>
  );
}
