import {createHash} from 'node:crypto';
import {z} from 'zod';
export const priceProviders=['CBSL','HARTI','DCS'] as const;
const hosts={CBSL:'cbsl.gov.lk',HARTI:'harti.gov.lk',DCS:'statistics.gov.lk'} as const;
const date=z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(s=>{const d=new Date(s+'T00:00:00Z');return !Number.isNaN(d.getTime())&&d.toISOString().slice(0,10)===s&&s>='1900-01-01';},'Invalid calendar date');
const label=z.string().trim().min(1).max(100).transform(s=>s.normalize('NFKC').replace(/\s+/g,' ').toLowerCase()).refine(s=>!/[\x00-\x1f\x7f]/.test(s),'Invalid label');
export const priceObservationSchema=z.object({observedOn:date,market:label,commodity:label,variety:label,unit:label.transform(u=>({kilogram:'kg',kilograms:'kg',litre:'l',litres:'l',gram:'g',grams:'g'} as Record<string,string>)[u]??u),basis:z.enum(['retail','wholesale']),priceLkr:z.string().regex(/^\d{1,10}(?:\.\d{1,2})?$/).refine(v=>Number(v)>0,'Positive price required').transform(v=>Number(v).toFixed(2))}).strict();
export function seriesKey(r:{market:string;commodity:string;variety:string;unit:string;basis:string}){return JSON.stringify([r.market,r.commodity,r.variety,r.unit,r.basis]);}
export const priceReportSchema=z.object({provider:z.enum(priceProviders),sourceUrl:z.string().url().max(2000),reportDate:date,observations:z.array(priceObservationSchema).min(1).max(1000)}).strict().superRefine((r,ctx)=>{
 let url:URL;try{url=new URL(r.sourceUrl);}catch{return;}
 const host=hosts[r.provider];
 if(url.protocol!=='https:'||url.username||url.password||url.port||url.hash||!(url.hostname===host||url.hostname==='www.'+host))ctx.addIssue({code:'custom',path:['sourceUrl'],message:'Use a direct HTTPS report from the named official provider'});
 const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Colombo',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
 if(r.reportDate>today)ctx.addIssue({code:'custom',path:['reportDate'],message:'Report cannot be future dated'});
 const seen=new Set<string>();
 for(const [i,o] of r.observations.entries()){
  const key=o.observedOn+seriesKey(o);
  if(seen.has(key))ctx.addIssue({code:'custom',path:['observations',i],message:'Duplicate observation identity'});
  seen.add(key);
  if(o.observedOn>r.reportDate)ctx.addIssue({code:'custom',path:['observations',i,'observedOn'],message:'Observation cannot follow report date'});
 }
});
export type PriceReportInput=z.infer<typeof priceReportSchema>;
export function reportFingerprint(r:PriceReportInput){
 const observations=[...r.observations].sort((a,b)=>{const x=a.observedOn+seriesKey(a),y=b.observedOn+seriesKey(b);return x<y?-1:x>y?1:0;});
 return createHash('sha256').update(JSON.stringify([r.provider,r.sourceUrl,r.reportDate,observations.map(o=>[o.observedOn,seriesKey(o),o.priceLkr])])).digest('hex');
}
export function dateOnly(v:Date){return v.toISOString().slice(0,10);}
export function toDate(v:string){return new Date(v+'T00:00:00Z');}
export function priceChange(previous:number,current:number){return previous>0?Math.round((current-previous)/previous*10000)/100:null;}
export function csvCell(value:string){const safe=/^[\s]*[=+\-@\t\r]/.test(value)?"'"+value:value;return '"'+safe.replace(/"/g,'""')+'"';}
