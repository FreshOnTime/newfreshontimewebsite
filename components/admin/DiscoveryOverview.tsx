'use client';

import { useEffect, useState } from 'react';
import type { DiscoveryInsights } from '@/lib/discoveryInsights';
import { DiscoveryInsightsPanel } from './DiscoveryInsightsPanel';
import Link from 'next/link';
import {
  ArrowRight, BookOpen, Building2, ClipboardList, Globe2, Layers, Mail,
  MapPin, MessageSquare, Package, Radio, RefreshCw, Store, Users, Heart, ShieldCheck, CalendarDays, Sprout,
} from 'lucide-react';
import { readWorkspace } from '@/lib/api/workspace-read';
import { WorkspaceHero, WorkspaceLinkRow, WorkspaceMetric } from '@/components/workspace/WorkspaceContent';

type Data = { insights?: DiscoveryInsights | null; metrics: Record<string, number | null>; auth: { managedEnabled: boolean; legacyMailConfigured: boolean } };

const totals = [
  { key: 'publicBusinesses', label: 'Published business pages', href: '/admin/suppliers', icon: Store },
  { key: 'publicOfferings', label: 'Public product listings', href: '/admin/product-listings?visibility=public', icon: Package },
  { key: 'reviewedListings', label: 'Published independent listings', href: '/admin/discovery-prospects?status=approved', icon: MapPin },
  { key: 'members', label: 'Active member accounts', href: '/admin/users', icon: Users },
];

const reviews = [
  { key: 'pendingApplications', label: 'Business applications', href: '/admin/supplier-applications', icon: Building2 },
  { key: 'pendingListings', label: 'Independent listings to review', href: '/admin/discovery-prospects', icon: MapPin },
  { key: 'openEnquiries', label: 'Open support requests', href: '/admin/enquiries', icon: MessageSquare },
  { key: 'pendingLive', label: 'Live vendor applications', href: '/admin/live-vendors', icon: Radio },
  { key: 'pendingClaims', label: 'Ownership claims', href: '/admin/growth', icon: ShieldCheck },
];

const publishing = [
  { key: 'publishedArticles', label: 'Journal articles', href: '/admin/blogs', icon: BookOpen },
  { key: 'publishedContent', label: 'Published food content', href: '/admin/discovery-content', icon: Layers },
  { key: 'draftContent', label: 'Food content drafts', href: '/admin/discovery-content', icon: ClipboardList },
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
    return typeof value === 'number' && !error && !loading
      ? value.toLocaleString('en-LK')
      : <span aria-label={loading ? 'Loading count' : 'Count unavailable'}>{loading ? '…' : '–'}</span>;
  };

  const actionCount=!loading&&reviews.every(r=>typeof data?.metrics[r.key]==='number')&&!error?reviews.reduce((sum,r)=>sum+(data?.metrics[r.key]??0),0):null;
  const engagement=[{key:'profileViews',label:'Profile views'},{key:'itemViews',label:'Product views'},{key:'contactClicks',label:'Contact clicks'}];
  const maxEngagement=Math.max(1,...engagement.map(m=>data?.metrics[m.key]??0));
  function refresh() {
    setLoading(true);
    setError('');
    setVersion(current => current + 1);
  }

  return (
    <div className="ws-stack">
      <WorkspaceHero title="Discovery control centre" description="Your operating overview: monitor discovery, customer demand, publishing and the actions that need attention." action={
        <>
          <Link href="/admin/supplier-applications" className="ws-button ws-button-primary">Review applications <ArrowRight size={16} aria-hidden="true" /></Link>
          <button type="button" className="ws-button ws-button-outline" disabled={loading} onClick={refresh}>
            <RefreshCw size={15} className={loading ? 'animate-spin' : undefined} aria-hidden="true" /> Refresh overview
          </button>
        </>
      } />

      {error && <p className="ws-panel text-sm text-destructive" role="alert">{error} Use Refresh overview to try again.</p>}

      <section aria-label="Platform totals" aria-busy={loading}><div className="ws-dashboard-heading"><h2>Platform at a glance</h2><p>Current totals · select a card to manage</p></div><div className="ws-metrics ws-metrics-featured">
        {totals.map(({ key, ...item }) => <WorkspaceMetric key={key} {...item} value={count(key)} />)}
      </div></section>
      <section className="ws-action-summary" aria-label="Review queue summary"><div><p className="ws-note">Items awaiting review or support</p><strong>{actionCount===null?(loading?'…':'–'):actionCount.toLocaleString('en-LK')}</strong><p className="ws-note">Business applications, listings, claims, live vendors and support.</p></div><Link href="#review-title" className="ws-button ws-button-primary">Review action queue <ArrowRight size={16}/></Link></section>
      <section aria-label="Newsletter audience"><div className="ws-dashboard-heading"><h2>Audience &amp; retention</h2><p>Confirmed newsletter subscriptions and outstanding confirmation requests.</p></div><div className="ws-metrics ws-metrics-featured">{[{key:'confirmedNewsletterSubscribers',label:'Confirmed subscribers'},{key:'newsletterNew30d',label:'Confirmed in last 30 days'},{key:'confirmedPopupSubscribers',label:'Active popup-attributed subscribers'},{key:'newsletterPending',label:'Pending email confirmations'}].map(({key,label})=><WorkspaceMetric key={key} label={label} value={count(key)} icon={Mail} href="/admin/newsletter"/>)}</div><p className="ws-note mt-2">Popup attribution uses the recorded subscription source, not popup impressions or a conversion rate.</p></section>
      <section aria-label="Editorial coverage"><div className="ws-dashboard-heading"><h2>Food knowledge &amp; events</h2><p>Current published CMS records</p></div><div className="ws-metrics">{[{key:'foodTraditions',label:'Food traditions',icon:BookOpen},{key:'foodGuides',label:'Food guides',icon:Layers},{key:'recipeGuides',label:'Published recipes',icon:BookOpen},{key:'homeGardeningGuides',label:'Home gardening',icon:Sprout},{key:'homeCookingGuides',label:'Home cooking',icon:BookOpen},{key:'upcomingEvents',label:'Upcoming events',icon:CalendarDays}].map(({key,label,icon})=><WorkspaceMetric key={key} label={label} value={count(key)} icon={icon} href="/admin/discovery-content"/>)}</div></section>
      <section aria-label="Growth metrics"><div className="ws-dashboard-heading"><h2>Demand &amp; growth</h2><p>Current records · not booked sales</p></div><div className="ws-metrics">{[{key:'openRequests',label:'Open requests',icon:ClipboardList},{key:'selectedQuotes',label:'Selected quotations',icon:MessageSquare},{key:'tradeListings',label:'Public wholesale listings',icon:Package},{key:'activePlans',label:'Active plan entitlements',icon:Store}].map(({key,...item})=><WorkspaceMetric key={key} {...item} value={count(key)} href="/admin/growth"/>)}</div></section>

      <div className="ws-columns">
        <section className="ws-panel ws-panel-tint" aria-labelledby="review-title">
          <h2 id="review-title" className="ws-panel-title">Action required</h2>
          <div className="ws-rows">{reviews.map(({ key, ...item }) => <WorkspaceLinkRow key={key} {...item} value={count(key)} />)}</div>
        </section>
        <section className="ws-panel" aria-labelledby="engagement-title"><h2 id="engagement-title" className="ws-panel-title">Discovery engagement</h2><p className="ws-note mb-4">Recorded interactions over the last 30 days. Clicks are not confirmed leads or sales.</p><div className="ws-engagement-bars">{engagement.map(m=><div className="ws-engagement-bar" key={m.key}><span className="text-sm">{m.label}</span><strong>{count(m.key)}</strong>{typeof data?.metrics[m.key]==='number'&&!error&&!loading&&<progress aria-label={m.label} value={data.metrics[m.key]??0} max={maxEngagement}/>}</div>)}</div><div className="ws-rows mt-4"><WorkspaceLinkRow href="/admin/growth" label="Saved picks" value={count('savedPicks')} icon={Heart}/><WorkspaceLinkRow href="/admin/growth" label="Business follows" value={count('followers')} icon={Users}/></div></section>
        {!loading && !error && <DiscoveryInsightsPanel report={data?.insights} />}
        <section className="ws-panel" aria-labelledby="publishing-title">
          <h2 id="publishing-title" className="ws-panel-title">Content management</h2>
          <div className="ws-rows">
            <WorkspaceLinkRow href="/admin/site-pages" label="Website pages" icon={Globe2} /><WorkspaceLinkRow href="/admin/newsletter" label="Newsletter Studio" icon={Mail} value={count("confirmedNewsletterSubscribers")}/>
            {publishing.map(({ key, ...item }) => <WorkspaceLinkRow key={key} {...item} value={count(key)} />)}
          </div>
        </section>
        <section className="ws-panel" aria-labelledby="activity-title">
          <h2 id="activity-title" className="ws-panel-title">Platform records</h2>
          <div className="ws-rows">{storefront.map(({ key, ...item }) => <WorkspaceLinkRow key={key} {...item} value={count(key)} />)}</div>
        </section>
        <section className="ws-panel" aria-labelledby="health-title"><h2 id="health-title" className="ws-panel-title">Operational health</h2><p className="ws-note">Queue records do not confirm provider delivery.</p>{!loading&&!error&&typeof data?.metrics.outboxOverdue==='number'&&data.metrics.outboxOverdue>0&&<p role="alert" className="mt-3 rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-950">Email processing needs attention. Check the scheduled worker and provider activity. Expired authentication links require a fresh request; do not resend old links.</p>}<div className="ws-rows"><WorkspaceLinkRow href="/admin/growth" label="Verified ownership claims" value={count('verifiedClaims')} icon={ShieldCheck}/></div><dl className="divide-y divide-border">{[{key:'outboxWaiting',label:'Emails awaiting processing'},{key:'outboxOverdue',label:'Pending more than 15 minutes past retry time'},{key:'outboxExpiredAuth',label:'Expired authentication emails still queued'},{key:'outboxExpiredLeases',label:'Expired worker leases'},{key:'outboxFailed',label:'Failed email records'}].map(m=><div key={m.key} className="flex items-center justify-between gap-3 py-3 text-sm"><dt>{m.label}</dt><dd className="font-semibold">{count(m.key)}</dd></div>)}</dl></section>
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
