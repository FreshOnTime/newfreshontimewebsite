import type { ReactNode } from 'react';
import type { RequestRow } from '@/lib/customerRequests';
import { formatColomboDateTime, formatColomboDay } from '@/lib/sriLankaTime';

export const typeLabels = { order: 'Order', booking: 'Booking', question: 'Question', quote: 'Quote request' } as const;
export const statusLabels = { new: 'New', confirmed: 'Confirmed', declined: 'Declined', completed: 'Completed', quoted: 'Quoted' } as const;

export function RequestCard({ row, children }: { row: RequestRow & { business?: string }; children?: ReactNode }) {
  return <article className="ws-panel space-y-2" data-request={row.reference ?? row.id}>
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h3 className="font-semibold">{typeLabels[row.type]}{row.name ? ` · ${row.name}` : ''}</h3>
      <span className={'ws-pill ' + (row.status === 'new' ? '' : 'ws-pill-quiet')}>{statusLabels[row.status]}</span>
    </div>
    <p className="text-sm text-muted-foreground">{[row.business, row.reference, 'sent ' + formatColomboDateTime(row.createdAt)].filter(Boolean).join(' · ')}</p>
    {row.neededAt && <p className="text-sm font-semibold">{row.type === 'quote' ? 'Needed by ' + formatColomboDay(row.neededAt) : formatColomboDateTime(row.neededAt)}</p>}
    <ul className="space-y-0.5 text-sm">{row.summary.map((line, index) => <li key={index} className="whitespace-pre-wrap break-words">{line}</li>)}</ul>
    {children}
  </article>;
}
