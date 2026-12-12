'use client';
import {useEffect,useState} from 'react';
import {Directions} from './DiscoveryLinks';
import Link from 'next/link';
import {validPublicCoordinates} from '@/lib/publicMapLocation';
export type FoodMapPin={id:string;name:string;handle:string;area:string;location:string;lat:number;lon:number;until?:string;category:string};
type TrailSelection={selectedId:string;onSelect:(id:string)=>void};
export default function FoodMap({pins,trail}:{pins:FoodMapPin[];trail?:TrailSelection}){
 // The same Food Map component provides a bounded multi-pin overview for editorial trails.
 // Ordinary directory and live-pin embeds retain their original behavior.
 const [selected,setSelected]=useState(''),[showMap,setShowMap]=useState(false),[mode,setMode]=useState('all'),[category,setCategory]=useState(''),[now,setNow]=useState(0);
 useEffect(()=>{const tick=()=>setNow(Date.now());tick();const timer=window.setInterval(tick,15000);return()=>window.clearInterval(timer);},[]);
 const categories=[...new Set(pins.map(p=>p.category))].sort();
 const visible=pins.filter(p=>validPublicCoordinates(p.lat,p.lon)&&(!p.until||new Date(p.until).getTime()>now)&&(mode==='all'||(mode==='live'?!!p.until:!p.until))&&(!category||p.category===category));
 const pin=visible.find(p=>p.id===selected)||visible[0];
 if(trail)return <TrailOverview pins={pins.filter(p=>validPublicCoordinates(p.lat,p.lon))} trail={trail}/>;
 return <div className="space-y-4">{pins.some(p=>p.until)&&<div className="flex flex-wrap gap-2" aria-label="Map pin type">{[['all','All pins'],['places','Public business locations'],['live','Live stops']].map(([value,label])=><button type="button" key={value} aria-pressed={mode===value} onClick={()=>setMode(value)} className={mode===value?'rounded-full bg-[#191c19] px-4 min-h-11 text-[#c6ee76]':'rounded-full border border-border min-h-11 px-4'}>{label}</button>)}</div>}<label className="block max-w-sm text-sm font-semibold">Food business type<select value={category} onChange={e=>setCategory(e.target.value)} className="mt-1 block w-full rounded-xl border border-border bg-background p-3"><option value="">All types</option>{categories.map(c=><option key={c}>{c}</option>)}</select></label><p role="status" className="text-sm text-muted-foreground">{visible.length} published coordinates · business-reported, not independently verified.</p>
 {!pin?<p>No matching published coordinates. <Link href="/live" className="underline">See all live vendors</Link> or browse the business list below.</p>:<div className="grid gap-4 lg:grid-cols-[1fr_2fr]"><div className="space-y-3"><label className="block font-semibold" htmlFor="food-map-vendor">Select a map location</label><select id="food-map-vendor" className="w-full rounded-xl border border-border bg-background p-3" value={pin.id} onChange={e=>setSelected(e.target.value)}>{visible.map(p=><option key={p.id} value={p.id}>{p.name} · {p.area} · {p.until?'Live':'Business'}</option>)}</select><div className="rounded-xl bg-[#242a24] p-4 text-[#f5f8f0]"><p className="text-[#c6ee76] text-xs">{pin.category}</p><p className="font-semibold mt-2">{pin.name}</p><p className="mt-2 text-sm">{pin.location} · {pin.area}</p><p className="mt-2 text-sm">{pin.until?'Reported serving until '+new Intl.DateTimeFormat('en-LK',{timeZone:'Asia/Colombo',dateStyle:'medium',timeStyle:'short'}).format(new Date(pin.until)):'Owner-published customer location; confirm before visiting.'}</p><Link href={'/makers/'+pin.handle} className="mt-3 inline-flex min-h-11 items-center text-[#c6ee76] underline">View business</Link><div><Directions lat={pin.lat} lon={pin.lon}/></div></div></div><div>{showMap?<iframe referrerPolicy="no-referrer" title={'OpenStreetMap location for '+pin.name} loading="lazy" className="h-[360px] w-full rounded-xl border border-border" src={'https://www.openstreetmap.org/export/embed.html?'+new URLSearchParams({bbox:[pin.lon-.015,pin.lat-.012,pin.lon+.015,pin.lat+.012].join(','),layer:'mapnik',marker:pin.lat+','+pin.lon}).toString()}/>:<div className="flex min-h-[240px] flex-col items-center justify-center gap-3 rounded-xl border border-border p-5 text-center"><p>Load the external OpenStreetMap embed to view the selected published location.</p><button type="button" className="fp26-action" onClick={()=>setShowMap(true)}>Load map</button></div>}<a className="mt-2 inline-block text-sm underline" href={'https://www.openstreetmap.org/?mlat='+pin.lat+'&mlon='+pin.lon+'#map=16/'+pin.lat+'/'+pin.lon} target="_blank" rel="noopener noreferrer">Open full map · © OpenStreetMap contributors</a></div></div>}</div>;
}

const zoom=16,tileSize=256,world=tileSize*2**zoom;
function project(lat:number,lon:number){const phi=lat*Math.PI/180;return {x:(lon+180)/360*world,y:(1-Math.log(Math.tan(phi)+1/Math.cos(phi))/Math.PI)/2*world};}
function TrailOverview({pins,trail}:{pins:FoodMapPin[];trail:TrailSelection}){
 const [tiles,setTiles]=useState(false),[tileFailed,setTileFailed]=useState(false);
 const width=640,height=460;
 const positions=pins.map(p=>({...p,...project(p.lat,p.lon)}));
 if(!positions.length)return <p>No mapped stops. Use the trail list below.</p>;
 const xs=positions.map(p=>p.x),ys=positions.map(p=>p.y);
 const left=(Math.min(...xs)+Math.max(...xs)-width)/2,top=(Math.min(...ys)+Math.max(...ys)-height)/2;
 const grid:{x:number;y:number}[]=[];
 for(let x=Math.floor(left/tileSize);x<=Math.floor((left+width)/tileSize);x++)for(let y=Math.floor(top/tileSize);y<=Math.floor((top+height)/tileSize);y++)grid.push({x,y});
 return <div className="space-y-3">
 <div className="relative overflow-hidden rounded-2xl border border-border bg-[#e3ebdf] aspect-[640/460] max-w-3xl">
 <svg viewBox={`0 0 ${width} ${height}`} className="absolute inset-0 h-full w-full" aria-hidden="true">
 <defs><pattern id="trail-grid" width="32" height="32" patternUnits="userSpaceOnUse"><path d="M 32 0 L 0 0 0 32" fill="none" stroke="#bdcdb8" strokeWidth="1"/></pattern></defs>
 <rect width={width} height={height} fill="url(#trail-grid)"/>
 {tiles&&!tileFailed&&grid.map(t=><image key={t.x+':'+t.y} href={`https://tile.openstreetmap.org/${zoom}/${t.x}/${t.y}.png`} x={t.x*tileSize-left} y={t.y*tileSize-top} width={tileSize} height={tileSize} onError={()=>setTileFailed(true)}/>)}
 <polyline points={positions.map(p=>`${p.x-left},${p.y-top}`).join(' ')} fill="none" stroke="#334b32" strokeWidth="3" strokeDasharray="6 6"/>
 </svg>
 {positions.map((p,i)=><button key={p.id} type="button" aria-label={`Stop ${i+1}: ${p.name}`} aria-pressed={trail.selectedId===p.id} onClick={()=>trail.onSelect(p.id)} style={{left:(p.x-left)/width*100+'%',top:(p.y-top)/height*100+'%'}} className={'absolute -translate-x-1/2 -translate-y-1/2 rounded-full min-h-11 min-w-11 border-2 border-white font-bold shadow '+(trail.selectedId===p.id?'bg-[#c6ee76] text-[#191c19]':'bg-[#191c19] text-white')}>{i+1}</button>)}
 <span className="absolute bottom-1 left-1 bg-white/90 px-2 py-1 text-[11px] text-[#191c19]">{tiles&&!tileFailed?'Street map · © OpenStreetMap contributors':'Geographic overview · not a walking route'}</span>
 </div>
 {!tiles?<button type="button" className="fp26-action" onClick={()=>setTiles(true)}>Load OpenStreetMap streets</button>:tileFailed?<p role="status">Street map unavailable. The numbered overview and directions below still work.</p>:<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer" className="text-xs underline">© OpenStreetMap contributors</a>}
 <p className="text-sm text-muted-foreground">Editorial coordinates, not business-published pins. Dashed lines show stop order, not walking directions.</p>
 <ol className="flex flex-wrap gap-2">{positions.map((p,i)=><li key={p.id}><button type="button" aria-pressed={trail.selectedId===p.id} className="min-h-11 rounded-full border border-border px-3 text-sm font-semibold" onClick={()=>trail.onSelect(p.id)}>{i+1}. {p.name}</button></li>)}</ol>
 </div>;
}
