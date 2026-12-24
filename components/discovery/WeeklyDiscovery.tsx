import Link from 'next/link';
import {ArrowUpRight,BookOpen,CalendarDays,ChefHat,Sprout,Store,Apple} from 'lucide-react';
import prisma from '@/lib/prisma';
import {publicMakerWhere} from '@/lib/makers';
import {businessTypeLabel} from '@/lib/businessTypes';
import {localWeek,weeklyIndex} from '@/lib/weeklyDiscovery';
import {ShareDiscovery} from './ShareDiscovery';
import {absoluteUrl} from '@/lib/config/site';
export const weeklyLinks=[
 {href:'/kitchen',title:'FreshPick Kitchen',desc:'Simple Sri Lankan recipes and everyday cooking.',icon:ChefHat},
 {href:'/garden',title:'FreshPick Garden',desc:'Home gardening and seasonal planting guidance.',icon:Sprout},
 {href:'/this-weekend',title:'This weekend in Sri Lanka',desc:'Food events, markets and maker-reported drops.',icon:CalendarDays},
 {href:'/in-season',title:'What’s in season',desc:'Monthly produce guidance and ingredient discovery.',icon:Apple},
 {href:'/business-of-the-week',title:'Business of the Week',desc:'Meet a different local business each week.',icon:Store},
 {href:'/stories',title:'Food stories',desc:'Read and share stories from our food community.',icon:BookOpen}
];
export function WeeklyDiscoveryLinks(){return <section className="my-8 rounded-3xl bg-fp-charcoal p-6 text-fp-on-dark sm:p-10" aria-labelledby="weekly-discovery-title"><p className="text-xs font-semibold uppercase tracking-widest text-fp-leaf">A fresh reason to return</p><h2 id="weekly-discovery-title" className="mt-3 text-3xl font-semibold tracking-tight sm:text-5xl">Make good food part of your week.</h2><p className="mt-3 max-w-2xl text-fp-on-dark-muted">Cook something new, grow your own ingredients, discover a local maker or plan your next food outing.</p><div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{weeklyLinks.map(({href,title,desc,icon:Icon})=><Link key={href} href={href} className="rounded-2xl border border-white/15 bg-fp-charcoal-raised p-5 hover:border-fp-leaf focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"><Icon className="text-fp-leaf" size={25} aria-hidden="true"/><h3 className="mt-3 font-semibold">{title}</h3><p className="mt-2 text-sm text-fp-on-dark-muted">{desc}</p><span className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-fp-leaf">Explore <ArrowUpRight size={15}/></span></Link>)}</div></section>;}
export async function getWeeklyBusiness(now=new Date()){
 const where={...publicMakerWhere,NOT:{sponsoredFrom:{not:null,lte:now},sponsoredUntil:{not:null,gt:now}},createdAt:{lt:localWeek(now).start}};
 const count=await prisma.supplier.count({where});
 if(!count)return null;
 return prisma.supplier.findFirst({where,orderBy:[{createdAt:'asc'},{id:'asc'}],skip:weeklyIndex(localWeek(now).index,count),select:{id:true,name:true,makerHandle:true,makerTown:true,makerBio:true,businessType:true}});
}
export async function WeeklyBusinessCard(){const business=await getWeeklyBusiness().catch(error=>{console.error('Weekly business unavailable',error);return null;});if(!business?.makerHandle)return <section className="rounded-2xl border border-border p-6"><h2 className="text-xl font-semibold">Discover local food businesses</h2><p className="mt-2">Explore published businesses while this week’s spotlight becomes available.</p><Link href="/makers" className="fp26-textlink">Browse businesses</Link></section>;const href='/makers/'+business.makerHandle;return <section className="rounded-3xl bg-fp-charcoal-raised p-6 text-fp-on-dark sm:p-9"><p className="text-sm font-semibold text-fp-leaf">Weekly discovery · rotating public profile</p><h2 className="mt-3 text-3xl font-semibold">{business.name}</h2><p className="mt-2 text-fp-on-dark-muted">{businessTypeLabel(business.businessType)} · {business.makerTown||'Sri Lanka'}</p>{business.makerBio&&<p className="mt-4 line-clamp-4 text-fp-on-dark-muted">{business.makerBio}</p>}<div className="mt-5 flex flex-wrap items-center gap-4"><Link href={href} className="rounded-full bg-fp-leaf-hover px-5 py-3 font-semibold text-fp-charcoal">Meet the business</Link><ShareDiscovery title={business.name} url={absoluteUrl(href)} track={{event:'share_business',id:business.id}}/></div><p className="mt-4 text-xs text-fp-on-dark-muted">Rotating discovery, not a rating, paid placement or editorial endorsement.</p></section>;}
export function GrowthHubHeader({label,title,desc}:{label:string;title:string;desc:string}){return <header className="rounded-3xl bg-fp-charcoal p-6 text-fp-on-dark sm:p-10"><p className="text-xs font-semibold uppercase tracking-widest text-fp-leaf">{label}</p><h1 className="mt-3 text-4xl font-semibold tracking-tight sm:text-6xl">{title}</h1><p className="mt-4 max-w-2xl leading-7 text-fp-on-dark-muted">{desc}</p></header>;}
