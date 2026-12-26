import Link from 'next/link';
import {christmasHamperOffers} from '@/data/christmasHamperOffers';
import {compareHampers,hamperComparisonPath,parseHamperFilters,sriLankaDate,type HamperSearchParams,type OfferEvaluation} from '@/lib/hamperComparison';

const currency=(n:number)=>'Rs. '+n.toLocaleString('en-LK',{maximumFractionDigits:2});
const inputClass='block min-h-11 w-full min-w-0 rounded-lg border border-fp-line bg-white px-3 py-2 text-base text-fp-charcoal focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fp-leaf';
const list=(values:readonly string[]|null)=>values===null?'Not published':values.length?values.join(', '):'Not offered';
function OfferCard({row}:{row:OfferEvaluation}){
 const {offer,delivery,totalLkr}=row;
 const fields=[
  ['Contents',offer.contents.join(', ')+(offer.contentsNote?' — '+offer.contentsNote:'')],
  ['Delivery areas',list(offer.delivery?.map(d=>d.area)??null)],
  ['Pickup areas',list(offer.pickupAreas)],
  ['Delivery fee',delivery?.feeLkr!=null?currency(delivery.feeLkr):'Not known for selected area'],
  ['Delivery by',delivery?.deliveryBy??'Not published for selected area'],
  ['Order cutoff (Sri Lanka time)',delivery?.orderCutoff?.replace('T',' ').replace('+05:30','')??'Not published'],
  ['Lead time',delivery?.leadTime??'Not published'],
  ['Offer valid until',offer.validUntil??'Not published'],
  ['Last source check',offer.checkedOn],
 ];
 return <article className="min-w-0 rounded-xl border border-fp-line bg-white p-4 text-fp-charcoal sm:p-5" data-hamper-status={row.status}>
  <p className="text-xs font-semibold uppercase tracking-wide text-fp-green-ink">{offer.evidence==='seller-confirmed'?'Seller-confirmed':'Published by seller'}</p>
  <h4 className="mt-2 break-words text-xl font-semibold">{offer.name}</h4><p className="text-sm">{offer.seller}</p>
  <p className="mt-3 text-2xl font-semibold">{offer.priceKind==='starting'?'From ':''}{currency(offer.priceLkr)}</p>
  <p className="text-sm">{totalLkr===undefined?'Total with delivery not known':currency(totalLkr)+' including delivery to selected area'}</p>
  <dl className="mt-4 grid min-w-0 gap-3 border-t border-fp-line pt-4 text-sm sm:grid-cols-2">{fields.map(([label,value])=><div key={label} className="min-w-0 break-words"><dt className="font-semibold">{label}</dt><dd>{value}</dd></div>)}</dl>
  <div className="mt-4 rounded-lg bg-fp-mint p-3 text-sm"><p className="font-semibold">{row.status==='match'?'Why this matches':'What to confirm'}</p><ul className="mt-1 list-disc space-y-1 pl-5">{row.reasons.map(r=><li key={r}>{r}</li>)}</ul></div>
  <div className="mt-4 flex flex-wrap items-center gap-3"><a className="inline-flex min-h-11 items-center rounded-lg bg-brand-action px-4 font-semibold text-fp-charcoal underline-offset-4 hover:underline" href={offer.enquiryUrl}>Enquire with {offer.seller}</a><a className="inline-flex min-h-11 items-center underline underline-offset-4" href={offer.sourceUrl} target="_blank" rel="noopener noreferrer">Seller source</a></div>
 </article>;
}
export function HamperComparison({search}:{search:HamperSearchParams}){
 const now=new Date(),today=sriLankaDate(now),filters=parseHamperFilters(search,today);
 const {matches,unconfirmed}=compareHampers(christmasHamperOffers,filters,now);
 const candidates=[...matches,...unconfirmed];
 return <section id="compare-hampers" aria-labelledby="hamper-comparison-title" className="my-6 min-w-0 scroll-mt-28 rounded-2xl bg-fp-charcoal p-4 text-white sm:p-7">
  <p className="text-xs font-semibold uppercase tracking-widest text-fp-leaf">Christmas gifting · Compare before you enquire</p>
  <h2 id="hamper-comparison-title" className="mt-2 text-2xl font-semibold sm:text-3xl">Compare Christmas Hampers</h2>
  <p className="mt-2 max-w-3xl text-fp-on-dark-muted">Find a food hamper within your total budget, including delivery, to your area by your chosen date. FreshPick is a discovery platform, not the seller. Confirm details and arrange your purchase directly.</p>
  <form action={hamperComparisonPath} method="get" className="mt-5 grid min-w-0 gap-3 rounded-xl border border-white/20 p-3 sm:grid-cols-2 lg:grid-cols-4" aria-label="Filter Christmas hampers">
   <label className="min-w-0 text-sm font-semibold" htmlFor="hamper-budget">Maximum budget (LKR)<input id="hamper-budget" name="budget" type="number" min="0" max="1000000000" step="0.01" required defaultValue={filters.budget??''} className={inputClass}/></label>
   <label className="min-w-0 text-sm font-semibold" htmlFor="hamper-area">Delivery area<input id="hamper-area" name="area" type="text" maxLength={80} required defaultValue={filters.area} placeholder="e.g. Colombo" className={inputClass}/></label>
   <label className="min-w-0 text-sm font-semibold" htmlFor="hamper-date">Needed by (Sri Lanka time)<input id="hamper-date" name="neededBy" type="date" min={today} required defaultValue={filters.neededBy} className={inputClass}/></label>
   <button type="submit" className="min-h-11 self-end rounded-lg bg-brand-action px-4 py-2 font-semibold text-fp-charcoal focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">Compare hampers</button>
  </form>
  <p className="mt-2 text-sm text-fp-on-dark-muted">Use the seller&apos;s published delivery area name (for example Colombo). Starting prices or unknown delivery costs and dates are not treated as confirmed matches.</p>
  {filters.invalid?<p role="alert" className="mt-4 rounded-lg bg-white p-4 text-fp-charcoal">Enter a valid budget, area and date that is not in the past.</p>:<>
   <div className="mt-6 flex flex-wrap items-center justify-between gap-2"><h3 className="text-xl font-semibold">{matches.length} evidence-backed {matches.length===1?'match':'matches'}</h3><Link className="inline-flex min-h-11 items-center text-sm text-fp-leaf underline" href={hamperComparisonPath}>Reset filters</Link></div>
   <p className="mt-1 text-sm text-fp-on-dark-muted">Seller-confirmed means a confirmation supplied to FreshPick; published by seller means information from the seller&apos;s own page. Neither reserves stock or guarantees fulfilment.</p>
   <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">{[['Verified matches',matches.length],['Need confirmation',unconfirmed.length],['Budget',filters.budget===null?'Any':currency(filters.budget)]].map(([label,value])=><div key={label} className="min-w-0 rounded-lg border border-white/20 p-3"><p className="text-xs text-fp-on-dark-muted">{label}</p><p className="mt-1 text-xl font-semibold break-words">{value}</p></div>)}</div>
   {candidates.length>1&&<div className="mt-5 overflow-x-auto rounded-lg bg-white text-fp-charcoal"><table className="w-full min-w-[540px] text-left text-sm"><caption className="p-3 text-left font-semibold">Compare available evidence side by side</caption><thead><tr>{['Seller / hamper','Listed price','Total incl. delivery','Evidence'].map(x=><th key={x} scope="col" className="border-b p-3">{x}</th>)}</tr></thead><tbody>{candidates.map(row=><tr key={row.offer.id}><th scope="row" className="border-b p-3">{row.offer.seller} · {row.offer.name}</th><td className="border-b p-3">{row.offer.priceKind==='starting'?'From ':''}{currency(row.offer.priceLkr)}</td><td className="border-b p-3">{row.totalLkr===undefined?'Confirm with seller':currency(row.totalLkr)}</td><td className="border-b p-3">{row.status==='match'?'Matches selected filters':'Needs confirmation'}</td></tr>)}</tbody></table></div>}
   {matches.length?<div className="mt-3 grid gap-3 lg:grid-cols-2">{matches.map(row=><OfferCard key={row.offer.id} row={row}/>)}</div>:<div className="mt-3 rounded-xl bg-white p-4 text-fp-charcoal" role="status"><p className="font-semibold">{filters.neededBy?'No confirmed matches for your filters.':'Choose a needed-by date to check matches.'}</p><p className="mt-2 text-sm">No offer currently has enough evidence to satisfy all selected requirements. Try another budget, area or date, or explore the editorial references and food guides below. Ask the seller for an exact total, delivery coverage and a written delivery deadline.</p></div>}
   {unconfirmed.length>0&&<div className="mt-6"><h3 className="text-xl font-semibold">Seller listings requiring confirmation</h3><p className="mt-1 text-sm text-fp-on-dark-muted">These are leads to enquire about, not confirmed matches.</p><div className="mt-3 grid gap-3 lg:grid-cols-2">{unconfirmed.map(row=><OfferCard key={row.offer.id} row={row}/>)}</div></div>}
  </>}
  <a href="/resources/hamper-buying-checklist.csv" download className="mt-5 inline-flex min-h-11 items-center rounded-lg border border-white/40 px-4 font-semibold text-white underline">Download hamper comparison worksheet (CSV)</a><p className="mt-5 text-sm text-fp-on-dark-muted">Editorial references below are separate from offers. Sources are retired from comparison after seven days without a recheck; seller expiry and order cutoffs apply independently.</p>
 </section>;
}
