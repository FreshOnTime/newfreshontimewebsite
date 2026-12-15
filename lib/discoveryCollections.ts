import {z} from 'zod';
import {savedHref} from './savedDiscovery';
export const MAX_COLLECTIONS=30;
export const MAX_COLLECTION_ITEMS=50;
export const collectionTitle=z.string().trim().min(1).max(80);
const owner=z.string().min(1).max(120);
const id=z.string().uuid();
const hrefs=z.array(savedHref).max(MAX_COLLECTION_ITEMS).refine(a=>new Set(a).size===a.length);
export const collectionAction=z.discriminatedUnion('action',[
 z.object({action:z.literal('create'),accountId:owner,title:collectionTitle,hrefs}).strict(),
 z.object({action:z.literal('update'),accountId:owner,id,version:z.string().datetime(),title:collectionTitle,hrefs}).strict(),
 z.object({action:z.literal('share'),accountId:owner,id,version:z.string().datetime(),enabled:z.boolean()}).strict(),
 z.object({action:z.literal('delete'),accountId:owner,id,version:z.string().datetime()}).strict(),
]);
export const shareToken=z.string().regex(/^[a-f0-9]{64}$/);
