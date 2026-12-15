/** Bounded deterministic search. No LLM, external service, or personal tracking. */
const foodSpelling:Readonly<Record<string,string>>=Object.freeze({choclate:'chocolate',chocalate:'chocolate',cofee:'coffee',coffe:'coffee',bakrey:'bakery',resturant:'restaurant',restaraunt:'restaurant',sandwhich:'sandwich',sourdouh:'sourdough',vegitarian:'vegetarian'});
export function searchTerms(value:string){
 return [...new Set(value.trim().slice(0,100).toLowerCase().split(/\s+/u).filter(Boolean).map(term=>Object.prototype.hasOwnProperty.call(foodSpelling,term)?foodSpelling[term]:term))].slice(0,8);
}
export function containsTerm(value:string){return {contains:value,mode:'insensitive' as const};}
export function positiveFilter(value:unknown,max=100000000):number|undefined{
 if(typeof value!=='string'||!/^\d{1,9}$/.test(value))return undefined;
 const n=Number(value);return n>0&&n<=max?n:undefined;
}
export function nonnegativeFilter(value:unknown,max=365):number|undefined{
 return value==='0'?0:positiveFilter(value,max);
}
export function tradeFilters(query:{q?:unknown;area?:unknown;quantity?:unknown;maxPrice?:unknown;maxLead?:unknown;sort?:unknown}){
 const text=(v:unknown)=>typeof v==='string'?v.trim().slice(0,100):'';
 const sort=query.sort==='price'||query.sort==='lead'?query.sort:'recent';
 return {q:text(query.q),area:text(query.area),quantity:positiveFilter(query.quantity,100000),maxPrice:positiveFilter(query.maxPrice),maxLead:nonnegativeFilter(query.maxLead),sort};
}
export function rankAffinities(values:readonly string[],limit=8){
 const counts=new Map<string,number>();
 for(const value of values)if(value)counts.set(value,(counts.get(value)||0)+1);
 return [...counts].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0])).slice(0,limit).map(([value])=>value);
}
