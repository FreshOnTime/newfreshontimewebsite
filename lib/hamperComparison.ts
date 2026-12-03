// Comparison rules are independent of the UI and use Sri Lanka calendar dates.
export type DeliveryEvidence = {
  area: string;
  feeLkr: number | null;
  // Explicit seller evidence: orders placed by cutoff can arrive by this date.
  deliveryBy: string | null;
  orderCutoff: string | null; // ISO timestamp with +05:30 offset
  leadTime: string | null;
};
export type HamperOffer = {
  id: string;
  seller: string;
  name: string;
  contents: readonly string[];
  contentsNote?: string;
  priceLkr: number;
  priceKind: 'exact' | 'starting';
  evidence: 'seller-confirmed' | 'published-by-seller';
  sourceUrl: string;
  enquiryUrl: string;
  checkedOn: string;
  validUntil: string | null; // seller-stated last valid date, not editorial review date
  availability: 'available' | 'unknown' | 'unavailable';
  delivery: readonly DeliveryEvidence[] | null; // null = unknown; [] = no delivery
  pickupAreas: readonly string[] | null;
};
export type HamperSearchParams = Record<string, string | string[] | undefined>;
export type HamperFilters = {budget: number | null; area: string; neededBy: string; invalid: boolean};
export type OfferEvaluation = {offer: HamperOffer; status: 'match' | 'unconfirmed' | 'excluded'; reasons: string[]; delivery?: DeliveryEvidence; totalLkr?: number};
export const hamperComparisonPath = '/seasonal/christmas-hampers#compare-hampers';

export function sriLankaDate(now: Date): string {
  const parts = new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Colombo',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now);
  const get = (type: string) => parts.find(p=>p.type===type)?.value;
  return [get('year'),get('month'),get('day')].join('-');
}
function validDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const time = Date.parse(value+'T00:00:00Z');
  return Number.isFinite(time) && new Date(time).toISOString().slice(0,10)===value;
}
const norm=(s:string)=>s.trim().toLowerCase().replace(/\s+/g,' ');
const money=(n:number)=>Number.isFinite(n)&&n>=0;
const knownMoney=(n:number|null):n is number=>n!==null&&money(n);
const cutoffTime=(s:string|null)=>s&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2})?\+05:30$/.test(s)&&validDate(s.slice(0,10))?Date.parse(s):NaN;
export function parseHamperFilters(search: HamperSearchParams, today: string): HamperFilters {
  const budget=search.budget??'5000', area=search.area??'Colombo', neededBy=search.neededBy??'';
  const b=typeof budget==='string'?budget.trim():'';
  const a=typeof area==='string'?area.trim():'';
  const d=typeof neededBy==='string'?neededBy:'';
  const numeric=b!==''&&/^\d+(?:\.\d{1,2})?$/.test(b)&&money(Number(b))&&Number(b)<=1e9;
  return {budget:numeric?Number(b):null,area:a.slice(0,80),neededBy:d,
    invalid:!numeric||!a||a.length>80||typeof neededBy!=='string'||(d!==''&&(!validDate(d)||d<today))};
}

export function evaluateHamper(offer:HamperOffer, filters:HamperFilters, now:Date):OfferEvaluation {
  const today=sriLankaDate(now);
  const excluded=(reason:string):OfferEvaluation=>({offer,status:'excluded',reasons:[reason]});
  if(filters.invalid) return excluded('Choose valid filters.');
  // A seven-day editorial recheck window is not a seller expiry or stock guarantee.
  const reviewed=Date.parse(offer.checkedOn+'T00:00:00Z');
  const age=(Date.parse(today+'T00:00:00Z')-reviewed)/86400000;
  if(!validDate(offer.checkedOn)||!Number.isFinite(age)||age<0||age>7) return excluded('Source needs rechecking.');
  if(offer.validUntil!==null&&(!validDate(offer.validUntil)||offer.validUntil<today)) return excluded('Offer expired.');
  if(offer.availability==='unavailable'||!money(offer.priceLkr)) return excluded('Offer unavailable.');
  if(filters.budget!==null&&offer.priceLkr>filters.budget) return excluded('Hamper price exceeds budget.');
  const reasons:string[]=[];
  const delivery=offer.delivery?.find(d=>norm(d.area)===norm(filters.area));
  if(offer.delivery!==null&&!delivery) return excluded('No published delivery coverage for this area.');
  if(!delivery) reasons.push('Delivery area not known.');
  if(offer.validUntil===null) reasons.push('Seller has not stated when the offer expires.');
  if(offer.availability!=='available') reasons.push('Current availability is not confirmed.');
  if(offer.priceKind==='starting') reasons.push('Starting price only; final hamper price is unknown.');
  const fee=delivery?.feeLkr??null;
  const totalLkr=knownMoney(fee)&&offer.priceKind==='exact'?Math.round((offer.priceLkr+fee)*100)/100:undefined;
  if(!knownMoney(fee)) reasons.push('Delivery fee for this area is unknown.');
  if(filters.budget!==null&&knownMoney(fee)&&offer.priceLkr+fee>filters.budget) return excluded('Price plus delivery exceeds budget.');
  const cutoff=cutoffTime(delivery?.orderCutoff??null);
  if(Number.isFinite(cutoff)&&now.getTime()>cutoff) return excluded('Order cutoff passed.');
  if(!Number.isFinite(cutoff)) reasons.push('Order cutoff is unknown.');
  const deliveryBy=delivery?.deliveryBy;
  if(!deliveryBy||!validDate(deliveryBy)||deliveryBy<today) reasons.push('No current seller-supported delivery-by date.');
  else if(Number.isFinite(cutoff)&&deliveryBy<(delivery?.orderCutoff??'').slice(0,10)) reasons.push('Delivery date and cutoff conflict.');
  else if(filters.neededBy&&deliveryBy>filters.neededBy) return excluded('Published delivery-by date is later than requested.');
  if(!filters.neededBy) reasons.push('Choose a needed-by date to check delivery.');
  if(filters.budget===null||!filters.area) reasons.push('Choose a budget and area.');
  return {offer,delivery,totalLkr,status:reasons.length?'unconfirmed':'match',reasons:reasons.length?reasons:[
    'Exact total LKR '+totalLkr+' is within your budget.',
    'Seller lists delivery to '+delivery!.area+' by '+deliveryBy+' if ordered by the published cutoff.'
  ]};
}
export function compareHampers(offers:readonly HamperOffer[],filters:HamperFilters,now:Date) {
  const rows=offers.map(offer=>evaluateHamper(offer,filters,now));
  return {matches:rows.filter(r=>r.status==='match').sort((a,b)=>(a.totalLkr??Infinity)-(b.totalLkr??Infinity)),unconfirmed:rows.filter(r=>r.status==='unconfirmed')};
}
