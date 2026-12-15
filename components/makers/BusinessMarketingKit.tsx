'use client';
import {useMemo,useState} from 'react';
import Link from 'next/link';
import {absoluteUrl} from '@/lib/config/site';
import {menuQr} from '@/lib/menuQr';
export default function BusinessMarketingKit({name,profilePath}:{name:string;profilePath:string}){
 const [notice,setNotice]=useState('');
 const profile=absoluteUrl(profilePath),menu=absoluteUrl(profilePath+'/menu');
 const qr=useMemo(()=>{try{return menuQr(menu)}catch{return null}},[menu]);
 const caption='Discover '+name+' on FreshPick. Explore our published offerings and contact us directly: '+profile;
 async function copy(value:string,label:string){try{await navigator.clipboard.writeText(value);setNotice(label+' copied.');}catch{setNotice('Clipboard unavailable. Select and copy the text below.');}}
 return <section className="fp2-marketing-kit ws-panel" aria-labelledby="marketing-kit-heading">
 <div className="ws-dashboard-heading"><div><p className="fp26-label">Share your business</p><h2 id="marketing-kit-heading">Your free marketing kit</h2><p>Turn menus, packaging and social posts into discovery opportunities.</p></div></div>
 <div className="grid gap-6 md:grid-cols-[12rem_1fr]">
 <div className="grid content-start gap-3">{qr&&<><svg viewBox={'0 0 '+qr.dimension+' '+qr.dimension} role="img" aria-label="QR code for your public menu" className="w-full max-w-48 border border-border bg-white" shapeRendering="crispEdges"><rect width="100%" height="100%" fill="white"/><path d={qr.path} fill="black"/></svg><a className="ws-button ws-button-outline justify-center" download="freshpick-menu-qr.svg" href={'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(qr.svg)}>Save QR code</a></>}{!qr&&<p className="text-sm">QR code unavailable. You can still share the menu link.</p>}<Link href={profilePath+'/menu'} className="text-sm font-semibold underline">Open printable menu</Link></div>
 <div className="grid content-start gap-3"><label className="grid gap-1 text-sm font-semibold">Public business page<input readOnly value={profile} className="min-h-11 w-full rounded-md border border-border bg-background px-3 text-sm font-normal" onFocus={e=>e.target.select()}/></label><button type="button" className="ws-button ws-button-outline justify-self-start" onClick={()=>void copy(profile,'Profile link')}>Copy business link</button><label className="grid gap-1 text-sm font-semibold">Digital menu<input readOnly value={menu} className="min-h-11 w-full rounded-md border border-border bg-background px-3 text-sm font-normal" onFocus={e=>e.target.select()}/></label><button type="button" className="ws-button ws-button-outline justify-self-start" onClick={()=>void copy(menu,'Menu link')}>Copy menu link</button><label className="grid gap-1 text-sm font-semibold">Suggested social caption<textarea readOnly rows={3} value={caption} className="rounded-md border border-border bg-background p-3 text-sm font-normal"/></label><button type="button" className="ws-button ws-button-primary justify-self-start" onClick={()=>void copy(caption,'Caption')}>Copy caption</button></div></div>
 <p className="text-xs text-muted-foreground mt-4">Scan-test the QR code before printing. Only use it while your menu is public. QR generation stays in your browser.</p>{notice&&<p role="status" className="mt-2 text-sm">{notice}</p>}
 </section>;
}
