/** Explicit, bounded parsing of common discovery queries; no AI or external requests. */
export function foodIntent(raw:unknown){
 const original=typeof raw==='string'?raw.trim().slice(0,100):'';
 let q=original, maxPrice='',area='';
 const budget=q.match(/\b(?:under|below|up to|less than)\s*(?:rs\.?|lkr)?\s*(\d[\d,]{0,8})(?![\d,])/i);
 if(budget){const n=Number(budget[1].replace(/,/g,''));if(Number.isInteger(n)&&n>0&&n<=100000000){maxPrice=String(n);q=q.replace(budget[0],' ');}}
 const location=q.match(/\s+in\s+([\p{L}][\p{L}\p{M} .'-]{1,40})$/u);
 if(location){area=location[1].trim();q=q.slice(0,location.index).trim();}
 q=q.replace(/\s+/g,' ').trim();
 return {q,area,maxPrice};
}
export function discoveryIntentHref(raw:unknown,area?:string){
 const p=foodIntent(raw),params=new URLSearchParams();
 if(p.q)params.set('q',p.q);
 if(area&&area.toLowerCase()!=='sri lanka')params.set('area',area);
 else if(p.area)params.set('area',p.area);
 if(p.maxPrice)params.set('maxPrice',p.maxPrice);
 return '/discover'+(params.size?'?'+params.toString():'');
}
