'use client';
import {useEffect,type AnchorHTMLAttributes} from 'react';
import {trackAcquisition} from '@/lib/acquisitionAnalytics';
let session:string|undefined;
function track(supplierId:string|undefined,itemId:string|undefined,kind:'profile_view'|'item_view'|'contact_click'){
 if(!supplierId)return;
 try{
  // Tab-scoped identifier survives reloads, without cookies or account identifiers.
  if(!session){try{const key='freshpick:discovery-session';session=sessionStorage.getItem(key)||crypto.randomUUID();sessionStorage.setItem(key,session);}catch{session=crypto.randomUUID();}}
  void fetch('/api/discovery/events',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({supplierId,itemId,kind,session}),keepalive:true}).catch(()=>{});
 }catch{}
}
export function DiscoveryView({supplierId,itemId}:{supplierId:string;itemId?:string}){
 useEffect(()=>{track(supplierId,itemId,itemId?'item_view':'profile_view');},[supplierId,itemId]);return null;
}
export function TrackedContact({supplierId,itemId,onClick,...props}:AnchorHTMLAttributes<HTMLAnchorElement>&{supplierId?:string;itemId?:string}){
 return <a {...props} onClick={event=>{track(supplierId,itemId,'contact_click');if(props.href?.startsWith('https://wa.me/'))trackAcquisition('whatsapp_contact_click');onClick?.(event);}}/>;
}
