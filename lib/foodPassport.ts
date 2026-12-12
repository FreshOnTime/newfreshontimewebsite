import {isBreakfastStopHref} from './breakfastTrail';
export type PassportEntry={href:string;title:string;date:string;note?:string};
export const passportHref=(href:string)=>isBreakfastStopHref(href)||/^\/(?:makers\/[a-zA-Z0-9_-]+(?:\/items\/[a-zA-Z0-9_-]+)?|food-atlas\/[a-zA-Z0-9_-]+)$/.test(href);
export const passportKind=(href:string)=>href.startsWith('/food-atlas/')?'Dish':href.includes('/items/')?'Product':'Business';
export function readPassport(raw:string):PassportEntry[]{
 try{const values:unknown=JSON.parse(raw);if(!Array.isArray(values))return [];
  const entries=new Map<string,PassportEntry>();
  for(const v of values){if(!v||typeof v.href!=='string'||!passportHref(v.href)||typeof v.title!=='string'||typeof v.date!=='string'||!Number.isFinite(Date.parse(v.date))||entries.has(v.href))continue;
   entries.set(v.href,{href:v.href,title:v.title.slice(0,150),date:v.date,...(typeof v.note==='string'?{note:v.note.slice(0,300)}:{})});if(entries.size>=200)break;
  }return [...entries.values()];
 }catch{return [];}
}
