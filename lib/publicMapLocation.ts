import {z} from 'zod';
export const publicMapLocationSchema=z.union([z.null(),z.object({latitude:z.number().finite().min(5.8).max(10),longitude:z.number().finite().min(79.4).max(82.1),consent:z.literal(true)}).strict()]);
export function validPublicCoordinates(lat:number|null,lon:number|null):boolean{
 return typeof lat==='number'&&typeof lon==='number'&&Number.isFinite(lat)&&Number.isFinite(lon)&&lat>=5.8&&lat<=10&&lon>=79.4&&lon<=82.1;
}
