'use client';
import {useEffect,type AnchorHTMLAttributes} from 'react';
import {browserId,entrySource} from './DiscoveryEntry';
import {trackAcquisition} from '@/lib/acquisitionAnalytics';
import {trackContact,trackEvent} from '@/lib/analytics';
let session:string|undefined;
/** A business page is identified by supplierId, an independent listing by prospectId. */
type Target={supplierId?:string;prospectId?:string};
function track({supplierId,prospectId}:Target,itemId:string|undefined,kind:'profile_view'|'item_view'|'contact_click',whatsapp=false){
 if(!supplierId&&!prospectId)return;
 try{
  // Tab-scoped identifier survives reloads, without cookies or account identifiers.
  if(!session){try{const key='freshpick:discovery-session';session=sessionStorage.getItem(key)||crypto.randomUUID();sessionStorage.setItem(key,session);}catch{session=crypto.randomUUID();}}
  void fetch('/api/discovery/events',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({supplierId,prospectId,itemId,kind,session,visitor:browserId(),source:entrySource(),whatsapp}),keepalive:true}).catch(()=>{});
 }catch{}
}
export function DiscoveryView({supplierId,prospectId,itemId,category}:Target&{itemId?:string;category?:string}){
 useEffect(()=>{track({supplierId,prospectId},itemId,itemId?'item_view':'profile_view');if(itemId)trackEvent('view_item',{item_id:itemId,item_category:category,business_id:supplierId});else trackEvent('view_business',{business_id:supplierId||prospectId,category});},[supplierId,prospectId,itemId,category]);return null;
}
export function TrackedContact({supplierId,prospectId,itemId,onClick,...props}:AnchorHTMLAttributes<HTMLAnchorElement>&Target&{itemId?:string}){
 return <a {...props} onClick={event=>{track({supplierId,prospectId},itemId,'contact_click',props.href?.startsWith('https://wa.me/'));if(props.href?.startsWith('https://wa.me/'))trackAcquisition('whatsapp_contact_click');trackContact(props.href,supplierId||prospectId,itemId);onClick?.(event);}}/>;
}
