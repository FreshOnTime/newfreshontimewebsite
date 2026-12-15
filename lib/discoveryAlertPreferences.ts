import {z} from 'zod';
export const alertKeys=['products','articles','batches','digest'] as const;
export type AlertKey=typeof alertKeys[number];
export type Preferences=Record<AlertKey,boolean>;
export type PreferenceDates={productsSince:Date|null;articlesSince:Date|null;batchesSince:Date|null;digestSince?:Date|null};
export const defaultPreferences:Preferences={products:false,articles:false,batches:false,digest:false};
export const preferenceInput=z.object({accountId:z.string().min(1).max(100),preferences:z.object({products:z.boolean(),articles:z.boolean(),batches:z.boolean(),digest:z.boolean().optional().default(false)}).strict()}).strict();
export const alertSyncInput=z.object({accountId:z.string().min(1).max(100)}).strict();
export function preferenceFlags(row:PreferenceDates|null):Preferences{
 return {products:!!row?.productsSince,articles:!!row?.articlesSince,batches:!!row?.batchesSince,digest:!!row?.digestSince};
}
export function nextPreferenceDates(input:Preferences,previous:PreferenceDates|null,now:Date):PreferenceDates{
 return {
  productsSince:input.products?previous?.productsSince??now:null,
  articlesSince:input.articles?previous?.articlesSince??now:null,
  batchesSince:input.batches?previous?.batchesSince??now:null,
  digestSince:input.digest?previous?.digestSince??now:null,
 };
}
export function alertWindow(since:Date,now:Date){
 return new Date(Math.max(since.getTime(),now.getTime()-7*86400000));
}
export function eligibleAlert(date:Date,enabledSince:Date|null,followedSince:Date|undefined,now:Date){
 return !!enabledSince&&!!followedSince&&date>=alertWindow(enabledSince,now)&&date>=followedSince&&date<=now;
}
