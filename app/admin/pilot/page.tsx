'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { authenticatedApiFetch } from '@/lib/api/authenticated-fetch';

type Step = { count: number; percent: number | null };
type Activity = { views: number; clicks: number; orders: number; bookings: number; questions: number; confirmed: number };
type Data = {
  funnel: { total: number; messaged: Step; replied: Step; approved: Step; claimed: Step; complete: Step; unprompted: number };
  totals: Activity;
  rows: { id: string; name: string; area: string | null; category: string; needsLink: boolean; stage: string; stageLabel: string; activity: Activity }[];
};
const steps = [
  { key: 'messaged', label: 'Messaged', of: 'of pilot businesses' },
  { key: 'replied', label: 'Replied', of: 'of messaged' },
  { key: 'approved', label: 'Approved', of: 'of messaged' },
  { key: 'claimed', label: 'Claimed', of: 'of messaged' },
  { key: 'complete', label: 'Profile complete', of: 'of messaged' },
] as const;
const activityColumns = [['views', 'Page views'], ['clicks', 'Link clicks'], ['orders', 'Orders started'], ['bookings', 'Bookings started'], ['questions', 'Questions started'], ['confirmed', 'Confirmed']] as const;

export default function PilotResults() {
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState('');
  const [stage, setStage] = useState('');
  const [version, setVersion] = useState(0);
  useEffect(() => {
    let active = true;
    setError('');
    void authenticatedApiFetch('/api/admin/pilot', { cache: 'no-store' }).then(async response => {
      const body = await response.json();
      if (!response.ok) throw new Error(body.error || 'Unable to load the results.');
      if (active) setData(body);
    }).catch(problem => { if (active) setError(problem.message); });
    return () => { active = false; };
  }, [version]);

  const stages = data ? [...new Map(data.rows.map(row => [row.stage, row.stageLabel])).entries()] : [];
  const rows = data?.rows.filter(row => !stage || row.stage === stage) ?? [];
  return <div className="max-w-6xl space-y-5">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h1 className="text-3xl font-semibold">Pilot results</h1>
      <button type="button" className="ws-button ws-button-outline" onClick={() => setVersion(v => v + 1)}>Refresh</button>
    </div>
    {error && <p role="alert">{error}</p>}
    {!data && !error && <p role="status">Loading results…</p>}
    {data && <>
      <section aria-labelledby="funnel" className="space-y-2">
        <h2 id="funnel" className="ws-panel-title">{data.funnel.total} pilot businesses</h2>
        <div className="ws-metrics sm:!grid-cols-5">
          {steps.map(step => <div key={step.key} className="ws-metric">
            <strong className="ws-metric-value">{data.funnel[step.key].count}</strong>
            <span className="ws-metric-label">{step.label}</span>
            <small>{data.funnel[step.key].percent === null ? '—' : `${data.funnel[step.key].percent}% ${step.of}`}</small>
          </div>)}
        </div>
        <p className="text-sm text-muted-foreground">Replied: pressed a button on the page. Approved: the page is public. Claimed: an owner account manages it. Profile complete: logo or cover photo, description, town, a working contact and at least three products with prices.{data.funnel.unprompted > 0 && ` ${data.funnel.unprompted} more answered through the public “Claim this business” button without being messaged.`}</p>
      </section>
      <section aria-labelledby="activity" className="space-y-2">
        <h2 id="activity" className="ws-panel-title">Customer activity</h2>
        <div className="ws-metrics sm:!grid-cols-3 lg:!grid-cols-6">
          {activityColumns.map(([key, title]) => <div key={key} className="ws-metric">
            <strong className="ws-metric-value">{data.totals[key]}</strong>
            <span className="ws-metric-label">{title}</span>
          </div>)}
        </div>
        <p className="text-sm text-muted-foreground">A request is “started” when the customer presses the button. We cannot see whether they pressed send in WhatsApp. “Confirmed” counts only requests the owner marked Confirmed. Views and clicks are kept for 90 days.</p>
      </section>
      <section aria-labelledby="businesses" className="ws-panel space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="businesses" className="ws-panel-title !mb-0">By business</h2>
          <label className="text-sm">Stage <select className="ml-2 min-h-11 rounded-lg border px-2" value={stage} onChange={e => setStage(e.target.value)}><option value="">All</option>{stages.map(([key, title]) => <option key={key} value={key}>{title}</option>)}</select></label>
        </div>
        <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Results by business">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead><tr className="border-b"><th className="py-2 pr-3">Business</th><th className="pr-3">Stage</th>{activityColumns.map(([key, title]) => <th key={key} className="pr-3 text-right">{title}</th>)}</tr></thead>
            <tbody>{rows.map(row => <tr key={row.id} className="border-b">
              <th scope="row" className="py-2 pr-3 font-normal"><Link className="underline" href={'/admin/discovery-prospects/' + row.id}>{row.name}</Link><span className="block text-xs text-muted-foreground">{[row.category, row.area, row.needsLink && 'Needs a link'].filter(Boolean).join(' · ')}</span></th>
              <td className="pr-3">{row.stageLabel}</td>
              {activityColumns.map(([key]) => <td key={key} className="pr-3 text-right tabular-nums">{row.activity[key]}</td>)}
            </tr>)}</tbody>
          </table>
        </div>
        {!rows.length && <p>No businesses at this stage. Run the pilot import if the list is empty.</p>}
      </section>
    </>}
  </div>;
}
