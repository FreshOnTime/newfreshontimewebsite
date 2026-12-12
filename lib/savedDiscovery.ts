import {z} from 'zod';
import {isBreakfastStopHref} from './breakfastTrail';
export const MAX_SAVED=1000;
export const IMPORT_LIMIT=100;
export const savedHref=z.string().max(500).refine(href=>isBreakfastStopHref(href)||/^\/(?:makers\/[a-z0-9-]+(?:\/(?:items|stories)\/[a-z0-9-]+)?|stories\/[a-z0-9-]+|places\/[a-z0-9-]+|food-atlas\/[a-z0-9-]+|traditions\/[a-z0-9-]+|guides\/[a-z0-9-]+|experiences\/events\/[a-z0-9-]+)$/.test(href));
export const savedPick=z.object({href:savedHref,title:z.string().trim().min(1).max(200),kind:z.string().trim().min(1).max(80)}).strict();
export type Pick=z.infer<typeof savedPick>;
const owner=z.string().min(1).max(100);
export const savedMutation=z.discriminatedUnion('action',[
 z.object({action:z.literal('save'),accountId:owner,pick:savedPick}).strict(),
 z.object({action:z.literal('remove'),accountId:owner,href:savedHref}).strict(),
 z.object({action:z.literal('import'),accountId:owner,picks:z.array(savedPick).min(1).max(IMPORT_LIMIT)}).strict(),
]);
export function readLocalPicks(raw:string):Pick[]{
 try{
  const values:unknown=JSON.parse(raw);if(!Array.isArray(values))return [];
  const unique=new Map<string,Pick>();
  for(const value of values){const parsed=savedPick.safeParse(value);if(parsed.success&&!unique.has(parsed.data.href))unique.set(parsed.data.href,parsed.data);if(unique.size>=MAX_SAVED)break;}
  return [...unique.values()];
 }catch{return [];}
}
