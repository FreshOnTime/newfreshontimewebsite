'use client';
import {useState} from 'react';
import Link from 'next/link';
type Pin={name:string;handle:string;area:string;location:string;lat:number;lon:number;until:string};
export default function FoodMap({pins}:{pins:Pin[]}){
 const [selected,setSelected]=useState(0);
 const pin=pins[selected];
 if(!pin)return <p>No currently serving vendors with published coordinates. <Link href="/live" className="underline">See all live vendors</Link>.</p>;
 const box=[pin.lon-.015,pin.lat-.012,pin.lon+.015,pin.lat+.012].join(',');
 const params=new URLSearchParams({bbox:box,layer:'mapnik',marker:pin.lat+','+pin.lon});
 return <div className="grid gap-4 lg:grid-cols-[1fr_2fr]"><div className="space-y-3"><label className="block font-semibold" htmlFor="food-map-vendor">Select a live vendor</label><select id="food-map-vendor" className="w-full rounded-xl border border-border bg-background p-3" value={selected} onChange={e=>setSelected(Number(e.target.value))}>{pins.map((p,i)=><option key={p.handle} value={i}>{p.name} · {p.area}</option>)}</select><div className="rounded-xl bg-[#242a24] p-4 text-[#f5f8f0]"><p className="font-semibold">{pin.name}</p><p className="mt-2 text-sm">{pin.location} · {pin.area}</p><p className="mt-2 text-sm">Reported serving until {new Intl.DateTimeFormat('en-LK',{timeZone:'Asia/Colombo',dateStyle:'medium',timeStyle:'short'}).format(new Date(pin.until))}</p><Link href={'/makers/'+pin.handle} className="mt-3 inline-flex min-h-11 items-center text-[#a9db76] underline">View business</Link></div></div><div><iframe title={'OpenStreetMap location for '+pin.name} loading="lazy" className="h-[360px] w-full rounded-xl border border-border" src={'https://www.openstreetmap.org/export/embed.html?'+params.toString()}/><a className="mt-2 inline-block text-sm underline" href={'https://www.openstreetmap.org/?mlat='+pin.lat+'&mlon='+pin.lon+'#map=16/'+pin.lat+'/'+pin.lon} target="_blank" rel="noopener noreferrer">Open full map · © OpenStreetMap contributors</a></div></div>;
}
