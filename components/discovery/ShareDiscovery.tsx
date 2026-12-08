'use client';
import {useEffect,useState} from 'react';
import {Share2,Copy,Download} from 'lucide-react';
export function ShareDiscovery({title,url}:{title:string;url:string}){
 const [status,setStatus]=useState(''),[busy,setBusy]=useState(false),[image,setImage]=useState('');
 useEffect(()=>()=>{if(image)URL.revokeObjectURL(image);},[image]);
 async function share(){
  setStatus('');
  try{
   if(typeof navigator.share==='function'){await navigator.share({title,url});return;}
   if(navigator.clipboard){await navigator.clipboard.writeText(url);setStatus('Link copied.');return;}
   setStatus('Copy the article address from your browser.');
  }catch(error){if(error instanceof DOMException&&error.name==='AbortError')return;setStatus('Unable to share. Copy the article address from your browser.');}
 }
 async function card(){if(busy)return;setBusy(true);setStatus('');try{
 const canvas=document.createElement('canvas');canvas.width=1080;canvas.height=1080;const ctx=canvas.getContext('2d');if(!ctx)throw Error('Canvas unavailable');
 ctx.fillStyle='#191c19';ctx.fillRect(0,0,1080,1080);ctx.fillStyle='#242a24';ctx.fillRect(44,44,992,992);
 ctx.fillStyle='#a9db76';ctx.font='bold 45px sans-serif';ctx.fillText('FreshPick',90,135);ctx.font='26px sans-serif';ctx.fillText('SRI LANKAN FOOD DISCOVERY',90,190);ctx.fillRect(90,235,900,3);
 ctx.fillStyle='#f5f8f0';ctx.font='bold 62px sans-serif';const words=title.trim().slice(0,160).split(/\s+/);let line='',y=350,lines=0;for(const word of words){const next=line?line+' '+word:word;if(ctx.measureText(next).width>900&&line){ctx.fillText(line,90,y,900);y+=80;lines++;line=word;if(lines===5){line='…';break;}}else line=next;}if(line)ctx.fillText(line,90,y,900);
 ctx.fillStyle='#a9db76';ctx.font='bold 32px sans-serif';ctx.fillText('Discover · Learn · Connect locally',90,880,900);ctx.font='26px sans-serif';ctx.fillText('freshpick.lk',90,945);
 const blob=await new Promise<Blob|null>(resolve=>canvas.toBlob(resolve,'image/png'));if(!blob)throw Error('Image unavailable');setImage(URL.createObjectURL(blob));setStatus('Your share image is ready. Use Download PNG or open the image.');
 }catch{setStatus('Unable to create the share card. You can still copy the link.');}finally{setBusy(false);}}
 async function copy(){try{if(!navigator.clipboard)throw Error('Clipboard unavailable');await navigator.clipboard.writeText(url);setStatus('Link copied.');}catch{setStatus('Select the link below to copy it manually.');}}
 return <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
  <button type="button" onClick={()=>void share()} className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold"><Share2 size={16} aria-hidden="true"/> Share</button>
  <button type="button" onClick={()=>void copy()} className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold"><Copy size={16} aria-hidden="true"/> Copy link</button>
  <button type="button" disabled={busy} onClick={()=>void card()} className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold"><Download size={16} aria-hidden="true"/> {busy?'Preparing…':'Create share image'}</button><span role="status" className="text-xs text-muted-foreground">{status}</span>{image&&<div className="w-full rounded-lg border p-3 flex flex-wrap items-center gap-3"><a href={image} download="freshpick-discovery.png" className="inline-flex min-h-11 items-center gap-2 font-semibold underline"><Download size={16}/> Download PNG</a><a href={image} target="_blank" rel="noopener noreferrer" className="underline text-sm">Open image</a><button type="button" onClick={()=>{setImage('');setStatus('');}} className="text-sm underline">Close</button></div>}{status.includes('copy it manually')&&<input readOnly aria-label="Article link" value={url} onFocus={e=>e.currentTarget.select()} className="w-full min-w-0 rounded-md border p-2 text-xs"/>}
 </div>;
}
