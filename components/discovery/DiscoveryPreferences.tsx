'use client';
import {useEffect,useState,type FormEvent} from 'react';
import Link from 'next/link';
import {useRouter} from 'next/navigation';
import {ArrowUpRight} from 'lucide-react';
import {trackAcquisition} from '@/lib/acquisitionAnalytics';
import {discoveryPreferenceKey as key,defaultDiscoveryPreference,normalizeDiscoveryPreference,discoveryPreferencePath,type DiscoveryPreference} from '@/lib/discoveryPreferences';
const options=[['','Everything'],['dining','Restaurants & cafés'],['makers','Food businesses'],['products','Food products'],['gifting','Food gifts'],['guides','Food guides'],['live','Live vendors']] as const;
export default function DiscoveryPreferences(){
 const [value,setValue]=useState<DiscoveryPreference>(defaultDiscoveryPreference),[remember,setRemember]=useState(false),[notice,setNotice]=useState('');
 const router=useRouter();
 useEffect(()=>{try{const raw=localStorage.getItem(key);if(raw){setValue(normalizeDiscoveryPreference(JSON.parse(raw)));setRemember(true);}}catch{}},[]);
 function clear(){setValue(defaultDiscoveryPreference);setRemember(false);try{localStorage.removeItem(key);window.dispatchEvent(new Event('freshpick:preferences-cleared'));setNotice('Preferences cleared from this browser.');}catch{setNotice('Browser storage is unavailable.');}}
 function submit(e:FormEvent<HTMLFormElement>){e.preventDefault();const next=normalizeDiscoveryPreference(value);try{if(remember)localStorage.setItem(key,JSON.stringify(next));else localStorage.removeItem(key);}catch{}trackAcquisition('discovery_search');router.push(discoveryPreferencePath(next));}
 return <section className="fp2-preferences my-8 border-y border-border py-6 sm:py-8" aria-labelledby="home-personal-discovery">
 <div className="grid gap-5 lg:grid-cols-[1fr_1.5fr] lg:items-end">
 <div><p className="fp26-label">Find your next favourite</p><h2 id="home-personal-discovery" className="mt-2 font-heading text-2xl sm:text-3xl">Make discovery yours.</h2><p className="mt-2 max-w-lg text-sm leading-6 text-muted-foreground">Choose what you want to find and where. No account needed.</p></div>
 <form action="/discover" onSubmit={submit} className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
 <label className="grid gap-1 text-sm font-medium">I’m looking for<select name="scope" value={value.scope} onChange={e=>setValue(v=>normalizeDiscoveryPreference({...v,scope:e.target.value}))} className="min-h-12 min-w-0 rounded-md border border-border bg-background px-3 text-base">{options.map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label>
 <label className="grid gap-1 text-sm font-medium">Town or area<input name="area" value={value.area} onChange={e=>setValue(v=>({...v,area:e.target.value}))} maxLength={100} placeholder="Anywhere in Sri Lanka" className="min-h-12 min-w-0 rounded-md border border-border bg-background px-3 text-base"/></label>
 <button type="submit" className="fp26-action min-h-12 justify-center">Find food <ArrowUpRight size={16} aria-hidden="true"/></button>
 <div className="flex flex-wrap items-center gap-x-4 gap-y-1 sm:col-span-3"><label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" checked={remember} onChange={e=>setRemember(e.target.checked)}/> Remember on this browser</label><button type="button" className="min-h-11 text-sm underline" onClick={clear}>Clear preferences</button></div>
 </form></div>
 {notice&&<p role="status" className="text-sm">{notice}</p>}
 <p className="mt-4 text-sm text-muted-foreground">Already found something you love? <Link href="/saved" className="font-semibold underline underline-offset-4">Open your saved picks</Link> or <Link href="/food-passport" className="font-semibold underline underline-offset-4">explore your Food Passport</Link>.</p>
 </section>;
}
