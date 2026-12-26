'use client';

import { useEffect, useState } from 'react';
import { useAdminQueue } from '@/components/admin/useAdminQueue';
import { QueueFeedback, QueuePager } from '@/components/admin/QueueFeedback';
import { RequestCard, typeLabels } from '@/components/requests/RequestCard';
import type { RequestRow } from '@/lib/customerRequests';
import { authenticatedApiFetch } from '@/lib/api/authenticated-fetch';

export default function AdminRequests() {
  const [business, setBusiness] = useState('');
  const [type, setType] = useState('');
  const [page, setPage] = useState(1);
  const [businesses, setBusinesses] = useState<{ value: string; name: string }[]>([]);
  const url = '/api/admin/requests?' + new URLSearchParams({ page: String(page), ...(business ? { business } : {}), ...(type ? { type } : {}) });
  const queue = useAdminQueue<RequestRow & { business: string }>(url, 'rows');
  useEffect(() => {
    void authenticatedApiFetch('/api/admin/requests', { cache: 'no-store' }).then(r => r.ok ? r.json() : null)
      .then(data => { if (data?.businesses) setBusinesses(data.businesses); }).catch(() => {});
  }, []);

  return <div className="max-w-4xl space-y-5">
    <h1 className="text-3xl font-semibold">WhatsApp requests</h1>
    <p>Orders, bookings and questions started on FreshPick, with quote requests. Saving one does not prove the customer pressed send in WhatsApp.</p>
    <div className="flex flex-wrap gap-3">
      <label className="grid min-w-0 gap-1 text-sm">Business
        <select className="min-h-11 max-w-full rounded-lg border px-2" value={business} onChange={e => { setBusiness(e.target.value); setPage(1); }}>
          <option value="">All businesses</option>
          {businesses.map(b => <option key={b.value} value={b.value}>{b.name}</option>)}
        </select>
      </label>
      <label className="grid gap-1 text-sm">Type
        <select className="min-h-11 rounded-lg border px-2" value={type} onChange={e => { setType(e.target.value); setPage(1); }}>
          <option value="">All types</option>
          {Object.entries(typeLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </label>
    </div>
    <QueueFeedback loading={queue.loading} error={queue.error} retry={queue.reload} />
    {!queue.loading && !queue.error && <>
      <p role="status">{queue.total} {queue.total === 1 ? 'request' : 'requests'}</p>
      {!queue.items.length && <p className="ws-panel">No requests yet. They appear when a customer uses Order, Book a table or Ask a question.</p>}
      {queue.items.map(row => <RequestCard key={row.source + row.id} row={row} />)}
      <QueuePager page={page} pages={queue.pages} change={setPage} />
    </>}
  </div>;
}
