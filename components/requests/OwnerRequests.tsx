'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { authenticatedApiFetch } from '@/lib/api/authenticated-fetch';
import type { RequestRow, RequestStatus } from '@/lib/customerRequests';
import { maxNoticeHours, requestOptionLabels, requestOptionValues, type RequestOption } from '@/lib/requestOptions';
import { colomboDay, formatColomboDay } from '@/lib/sriLankaTime';
import { RequestCard, statusLabels, typeLabels } from './RequestCard';
import { requestsChanged } from './useNewRequestCount';

type Business = {
  name: string; handle: string | null; whatsapp: string | null; live: boolean; sellsProducts: boolean;
  options: RequestOption[]; suggested: RequestOption[]; noticeHours: number;
};
type Data = { newCount: number; requests: RequestRow[]; business: Business };
type TypeFilter = 'all' | RequestRow['type'];

const typeFilters: [TypeFilter, string][] = [['all', 'All'], ['order', 'Orders'], ['booking', 'Bookings'], ['question', 'Questions'], ['quote', 'Quote requests']];
const actions: Record<RequestStatus, [RequestStatus, string][]> = {
  new: [['confirmed', 'Confirm'], ['declined', 'Decline']],
  confirmed: [['completed', 'Mark completed'], ['declined', 'Decline']],
  declined: [['new', 'Move back to new']],
  completed: [['new', 'Move back to new']],
};

export default function OwnerRequests() {
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState('');
  const [type, setType] = useState<TypeFilter>('all');
  const [status, setStatus] = useState('');

  const load = useCallback(async () => {
    try {
      const response = await authenticatedApiFetch('/api/business/requests', { cache: 'no-store' });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error || 'Unable to load your requests.');
      setData(body);
      setError('');
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : 'Unable to load your requests.');
    }
  }, []);
  useEffect(() => { void load(); }, [load]);

  async function save(method: 'PATCH' | 'PUT', body: object, key: string, done: string) {
    if (busy) return;
    setBusy(key);
    setError('');
    setNotice('');
    try {
      const response = await authenticatedApiFetch('/api/business/requests', { method, body: JSON.stringify(body) });
      const result = await response.json().catch(() => null);
      if (!response.ok) throw new Error(result?.error || 'Unable to save.');
      await load();
      setNotice(done);
      window.dispatchEvent(new Event(requestsChanged));
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : 'Unable to save.');
    } finally {
      setBusy('');
    }
  }

  if (!data) return error
    ? <section className="ws-panel" role="alert"><p>{error}</p><button type="button" className="ws-button ws-button-outline mt-3" onClick={() => void load()}>Try again</button></section>
    : <p role="status">Loading your requests…</p>;

  const rows = data.requests.filter(row => (type === 'all' || row.type === type) && (!status || row.status === status));
  const card = (row: RequestRow) => <RequestCard key={row.id} row={row}>
    {row.source === 'whatsapp'
      ? <div className="flex flex-wrap gap-2 pt-1">{actions[row.status as RequestStatus].map(([next, title], index) => <button key={next} type="button" disabled={busy === row.id}
          className={'ws-button ' + (index === 0 && row.status !== 'declined' && row.status !== 'completed' ? 'ws-button-primary' : 'ws-button-outline')}
          onClick={() => void save('PATCH', { id: row.id, status: next }, row.id, `${row.reference} is now ${statusLabels[next].toLowerCase()}.`)}>{title}<span className="sr-only"> {row.reference}</span></button>)}</div>
      : <Link className="inline-flex min-h-11 items-center text-sm underline" href={'/profile/growth#request-' + row.id}>Reply with a quotation</Link>}
  </RequestCard>;

  return <div className="ws-stack">
    {notice && <p role="status" className="rounded-lg border border-border bg-fp-mint p-3 text-sm">{notice}</p>}
    {error && <p role="alert" className="rounded-lg border border-destructive/40 p-3 text-sm">{error}</p>}
    <Buttons business={data.business} busy={busy === 'settings'} save={(options, noticeHours) => void save('PUT', { options, noticeHours }, 'settings', 'Saved. Your page shows the buttons you chose.')} />
    <section aria-labelledby="request-list" className="space-y-3">
      <h2 id="request-list" className="ws-panel-title">{data.newCount} new</h2>
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Type">
        {typeFilters.map(([value, title]) => <button key={value} type="button" aria-pressed={type === value} onClick={() => setType(value)}
          className={'ws-button ' + (type === value ? 'ws-button-primary' : 'ws-button-outline')}>{title}</button>)}
      </div>
      <label className="flex items-center gap-2 text-sm">Status
        <select className="min-h-11 rounded-lg border bg-background px-2" value={status} onChange={event => setStatus(event.target.value)}>
          <option value="">All</option>
          {Object.entries(statusLabels).map(([value, title]) => <option key={value} value={value}>{title}</option>)}
        </select>
      </label>
      {!rows.length && <p className="ws-panel text-sm">{data.requests.length ? 'Nothing matches these filters.' : `No ${type === 'all' ? 'requests' : typeLabels[type].toLowerCase() + ' requests'} yet. Share your page so customers can send one.`}</p>}
      {type === 'booking' ? <ByDay rows={rows} card={card} /> : rows.map(card)}
    </section>
  </div>;
}

/** Bookings grouped by the day they are for: today first, then what is coming, then the past. */
function ByDay({ rows, card }: { rows: RequestRow[]; card: (row: RequestRow) => React.ReactNode }) {
  const today = colomboDay(Date.now());
  const tomorrow = colomboDay(Date.now() + 86400000);
  const days = new Map<string, RequestRow[]>();
  for (const row of [...rows].sort((a, b) => (a.neededAt ?? '').localeCompare(b.neededAt ?? ''))) {
    const day = colomboDay(row.neededAt ?? row.createdAt);
    days.set(day, [...days.get(day) ?? [], row]);
  }
  const upcoming = [...days.keys()].filter(day => day > today).sort();
  const past = [...days.keys()].filter(day => day < today).sort().reverse();
  const group = (day: string, title: string) => <section key={day} className="space-y-2" aria-label={title}>
    <h3 className="font-semibold">{title}</h3>
    {days.get(day)?.map(card) ?? <p className="text-sm text-muted-foreground">No bookings today.</p>}
  </section>;
  const name = (day: string) => formatColomboDay(day + 'T12:00:00+05:30');
  if (!rows.length) return null;
  return <div className="space-y-5">
    {group(today, 'Today · ' + name(today))}
    {upcoming.map(day => group(day, (day === tomorrow ? 'Tomorrow · ' : '') + name(day)))}
    {past.length > 0 && <details><summary className="min-h-11 cursor-pointer font-semibold">Earlier days ({past.length})</summary><div className="mt-2 space-y-5">{past.map(day => group(day, name(day)))}</div></details>}
  </div>;
}

function Buttons({ business, busy, save }: { business: Business; busy: boolean; save: (options: RequestOption[], noticeHours: number) => void }) {
  const [options, setOptions] = useState(business.options);
  const [hours, setHours] = useState(String(business.noticeHours));
  const suggestion = business.suggested.filter(option => !business.options.includes(option));
  function submit(event: FormEvent) {
    event.preventDefault();
    save(options, Number(hours));
  }
  return <details className="ws-panel" open={!business.options.length}>
    <summary className="min-h-11 cursor-pointer font-semibold">WhatsApp buttons on your page · {business.options.length ? business.options.map(option => requestOptionLabels[option]).join(', ') : 'off'}</summary>
    {!business.whatsapp && <p role="alert" className="mt-2 rounded-lg bg-fp-mint p-3 text-sm">Buttons appear once you add a WhatsApp number. <Link className="underline" href="/dashboard">Add it in your profile</Link>.</p>}
    {business.whatsapp && <p className="mt-2 text-sm">Requests open WhatsApp to {business.whatsapp}.{business.live && business.handle && <> <Link className="underline" href={'/makers/' + business.handle}>See your page</Link>.</>}</p>}
    <form onSubmit={submit} className="mt-3 space-y-3">
      <fieldset className="flex flex-wrap gap-4"><legend className="text-sm font-semibold">Customers can send</legend>
        {requestOptionValues.map(option => <label key={option} className="inline-flex min-h-11 items-center gap-2 text-sm">
          <input type="checkbox" checked={options.includes(option)} onChange={event => setOptions(requestOptionValues.filter(value => value === option ? event.target.checked : options.includes(value)))} />{requestOptionLabels[option]}
        </label>)}
      </fieldset>
      {suggestion.length > 0 && <p className="text-xs text-muted-foreground">Suggested for your kind of business: {suggestion.map(option => requestOptionLabels[option]).join(', ')}.</p>}
      <label className="grid max-w-xs gap-1 text-sm font-semibold">Minimum notice for orders and bookings, in hours
        <input type="number" inputMode="numeric" min={0} max={maxNoticeHours} required value={hours} onChange={event => setHours(event.target.value)} className="min-h-11 rounded-lg border bg-background px-3 font-normal" />
        <span className="text-xs font-normal text-muted-foreground">For example, 48 for platters. Use 0 for no minimum.</span>
      </label>
      <button type="submit" className="ws-button ws-button-primary" disabled={busy}>{busy ? 'Saving…' : 'Save'}</button>
    </form>
  </details>;
}
