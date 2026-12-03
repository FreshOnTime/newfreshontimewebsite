import {editorialDiscoveries} from './editorialDiscoveries';

export const breakfastTrailPath='/food-map/colombo-breakfast-trail';
export const breakfastTrailTitle='The Colombo Breakfast Trail';
const doc=editorialDiscoveries.find(e=>e.id==='dept-coffee')!;
const kumbuk=editorialDiscoveries.find(e=>e.id==='cafe-kumbuk')!;
// Editorial references, not owner-managed or approved directory listings.
export const breakfastStops=[
 {id:'upalis',name:"Upali’s by Nawaloka",address:'65 C.W.W. Kannangara Mawatha, Colombo 7',lat:6.91263,lon:79.86508,dish:'Egg hopper and plain hoppers',reason:'Start with a classic Sri Lankan breakfast near Viharamahadevi Park.',url:'https://order.upalis.com/menu/breakfast',locationSource:'https://mapcarta.com/W233596648'},
 {id:kumbuk.id,name:kumbuk.name,address:'3/1 Thambiah Avenue, off Independence Avenue, Colombo 7',lat:6.9090042,lon:79.8647311,dish:'Meaty Breakfast Burrito',reason:'Continue into the leafy lanes for a modern café brunch.',url:kumbuk.url,locationSource:'https://www.kiik.lk/cafe-kumbuk',dishSource:'https://www.ubereats.com/lk/store/cafe-kumbuk/XMOohoUBQdCgLThZLhGkpw'},
 {id:doc.id,name:doc.name,address:'10A Philip Gunawardena Mawatha, Colombo 7',lat:6.90624,lon:79.86341,dish:'Shakshuka',reason:'Finish with a specialty-coffee-house take on brunch; share a plate if you are already full.',url:'https://deptofcoffee.lk/brunch/',locationSource:'https://lk.geoview.info/department_of_coffee%2C11675770795n'},
] as const;
export const breakfastStopHref=(id:string)=>breakfastTrailPath+'#stop-'+id;
export const isBreakfastStopHref=(href:string)=>breakfastStops.some(stop=>breakfastStopHref(stop.id)===href);
export function breakfastProgress(entries:readonly {href:string}[]){return breakfastStops.filter(stop=>entries.some(entry=>entry.href===breakfastStopHref(stop.id))).length;}
export function breakfastShareText(count:number,includeProgress:boolean){return includeProgress?(count===3?'I tried all 3 stops. Who’s coming next time?':count===2?'I tried 2 of 3. Who’s coming for the last stop?':`I tried ${count} of 3. Who’s coming along?`):undefined;}
export const breakfastDirections=(stop:typeof breakfastStops[number])=>'https://www.google.com/maps/dir/?api=1&destination='+encodeURIComponent(stop.name+' '+stop.address+' Sri Lanka');
