import type { DiscoveryInsights } from '@/lib/discoveryInsights';

export function DiscoveryInsightsPanel({ report }: { report?: DiscoveryInsights | null }) {
  if (!report) return <p className="ws-note">Additional discovery data is unavailable.</p>;
  const { visitors, identifiedViews, visits, whatsappVisits, sources, businesses, daily } = report;
  const google = sources.find(row => row.name === 'Google organic')?.views;
  const attributed = sources.some(row => row.name !== 'Unattributed');
  const peak = Math.max(1, ...daily.map(day => day.profiles + day.products));
  const metrics = [
    ['Unique visitors (estimated)', visitors ?? '–', 'Distinct browsers across ' + identifiedViews + ' identifiable views'],
    ['Google organic views', attributed ? google ?? 0 : '–', 'Estimated from referrers and campaign tags'],
    ['WhatsApp click-through', visits ? (100 * whatsappVisits / visits).toFixed(1) + '%' : '–',
      whatsappVisits + ' of ' + visits + ' eligible visits included a WhatsApp click'],
  ];
  return <section className="ws-panel" aria-labelledby="insights-heading">
    <h2 id="insights-heading" className="ws-panel-title">How people discover businesses</h2>
    <p className="ws-note mb-4">Last 30 days · One visit per tab, business and UTC day. Visitor and WhatsApp metrics use newly tracked views only. Older views appear as unattributed.</p>
    <dl className="grid gap-4 sm:grid-cols-3">
      {metrics.map(([label, value, note]) => <div key={label}>
        <dt className="text-sm">{label}</dt><dd className="text-2xl font-semibold">{value}</dd>
        <dd className="ws-note">{note}</dd>
      </div>)}
    </dl>
    <div className="my-5 grid gap-6 sm:grid-cols-2">
      {[{title:'Traffic sources by view', rows:sources}, {title:'Top businesses by profile views', rows:businesses}].map(({title,rows}) =>
        <div key={title}><h3 className="mb-2 font-semibold">{title}</h3>
          {!rows.length && <p className="ws-note">No views yet.</p>}
          <ol>{rows.map(({name,views},index) => <li key={index} className="flex justify-between gap-3 border-b py-2 text-sm">
            <span className="break-words min-w-0">{name}</span><strong>{views}</strong>
          </li>)}</ol>
        </div>)}
    </div>
    <h3 className="font-semibold">Daily profile and product views</h3>
    <p className="ws-note">UTC dates · First and last days are partial.</p>
    <div className="flex h-24 items-end gap-1 border-b my-2" aria-hidden="true">
      {daily.map(({day,profiles,products}) => <div key={day} className="flex-1 rounded-t bg-emerald-700"
        title={day + ' · ' + (profiles + products) + ' views'} style={{ height: (profiles + products) * 100 / peak + '%' }} />)}
    </div>
    <div className="flex justify-between text-xs"><span>{daily[0]?.day}</span><span>{daily[daily.length-1]?.day}</span></div>
    <details className="mt-3"><summary className="cursor-pointer">Daily views and contact clicks</summary>
      <div className="overflow-x-auto"><table className="w-full text-right text-sm">
        <thead><tr><th className="text-left">Date</th><th>Profiles</th><th>Products</th><th>Clicks</th></tr></thead>
        <tbody>{daily.map(day => <tr key={day.day}><th className="text-left font-normal">{day.day}</th>
          <td>{day.profiles}</td><td>{day.products}</td><td>{day.clicks}</td></tr>)}</tbody>
      </table></div>
    </details>
  </section>;
}
