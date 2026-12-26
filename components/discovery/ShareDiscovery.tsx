'use client';
import {useState} from 'react';
import {trackEvent} from '@/lib/analytics';
import {Share2,Copy} from 'lucide-react';
export function ShareDiscovery({title,url,track,compact}:{title:string;url:string;track?:{event:'share_product'|'share_business';id:string};compact?:boolean}){
 function shared(method:'native'|'copy'){if(track)trackEvent(track.event,{method,...(track.event==='share_product'?{item_id:track.id}:{business_id:track.id})});}
 const [status,setStatus]=useState('');
 async function copy(){try{if(!navigator.clipboard)throw Error('Clipboard unavailable');await navigator.clipboard.writeText(url);shared('copy');setStatus('Link copied.');}catch{setStatus('Select the link below to copy it manually.');}}
 async function share(){setStatus('');try{if(typeof navigator.share==='function'){await navigator.share({title,url});shared('native');return;}await copy();}catch(error){if(error instanceof DOMException&&error.name==='AbortError')return;await copy();}}
 return <div className="fp-share-actions flex min-w-0 flex-wrap items-center gap-2"><button type="button" onClick={()=>void share()} className="fp-share-button"><Share2 size={16} aria-hidden="true"/> Share</button>{!compact&&<button type="button" onClick={()=>void copy()} className="fp-share-button"><Copy size={16} aria-hidden="true"/> Copy link</button>}<span role="status" className="fp-share-feedback w-full text-xs">{status}</span>{status.includes('copy it manually')&&<input readOnly aria-label="Share link" value={url} onFocus={e=>e.currentTarget.select()} className="w-full min-w-0 rounded-md border p-2 text-xs"/>}</div>;
}
