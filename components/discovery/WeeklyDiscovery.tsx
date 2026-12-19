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
export function WeeklyDiscoveryLinks(){return <section className="my-8 rounded-3xl bg-[#191c19] p-6 text-[#f5f8f0] sm:p-10" aria-labelledby="weekly-discovery-title"><p className="text-xs font-semibold uppercase tracking-widest text-[#a9db76]">A fresh reason to return</p><h2 id="weekly-discovery-title" className="mt-3 text-3xl font-semibold tracking-tight sm:text-5xl">Make good food part of your week.</h2><p className="mt-3 max-w-2xl text-[#c7d3c2]">Cook something new, grow your own ingredients, discover a local maker or plan your next food outing.</p><div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{weeklyLinks.map(({href,title,desc,icon:Icon})=><Link key={href} href={href} className="rounded-2xl border border-white/15 bg-[#242a24] p-5 hover:border-[#a9db76] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"><Icon className="text-[#a9db76]" size={25} aria-hidden="true"/><h3 className="mt-3 font-semibold">{title}</h3><p className="mt-2 text-sm text-[#c7d3c2]">{desc}</p><span className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-[#a9db76]">Explore <ArrowUpRight size={15}/></span></Link>)}</div></section>;}
export async function getWeeklyBusiness(now=new Date()){
 const where={...publicMakerWhere,NOT:{sponsoredFrom:{not:null,lte:now},sponsoredUntil:{not:null,gt:now}},createdAt:{lt:localWeek(now).start}};
 const count=await prisma.supplier.count({where});
 if(!count)return null;
 return prisma.supplier.findFirst({where,orderBy:[{createdAt:'asc'},{id:'asc'}],skip:weeklyIndex(localWeek(now).index,count),select:{name:true,makerHandle:true,makerTown:true,makerBio:true,businessType:true}});
}
export async function WeeklyBusinessCard(){const business=await getWeeklyBusiness().catch(error=>{console.error('Weekly business unavailable',error);return null;});if(!business?.makerHandle)return <section className="rounded-2xl border border-border p-6"><h2 className="text-xl font-semibold">Discover local food businesses</h2><p className="mt-2">Explore published businesses while this week’s spotlight becomes available.</p><Link href="/makers" className="fp26-textlink">Browse businesses</Link></section>;const href='/makers/'+business.makerHandle;return <section className="rounded-3xl bg-[#242a24] p-6 text-[#f5f8f0] sm:p-9"><p className="text-sm font-semibold text-[#a9db76]">Weekly discovery · rotating public profile</p><h2 className="mt-3 text-3xl font-semibold">{business.name}</h2><p className="mt-2 text-[#c7d3c2]">{businessTypeLabel(business.businessType)} · {business.makerTown||'Sri Lanka'}</p>{business.makerBio&&<p className="mt-4 line-clamp-4 text-[#c7d3c2]">{business.makerBio}</p>}<div className="mt-5 flex flex-wrap items-center gap-4"><Link href={href} className="rounded-full bg-[#a9db76] px-5 py-3 font-semibold text-[#202e28]">Meet the business</Link><ShareDiscovery title={business.name} url={absoluteUrl(href)}/></div><p className="mt-4 text-xs text-[#c7d3c2]">Rotating discovery, not a rating, paid placement or editorial endorsement.</p></section>;}
export function GrowthHubHeader({label,title,desc}:{label:string;title:string;desc:string}){return <header className="rounded-3xl bg-[#191c19] p-6 text-[#f5f8f0] sm:p-10"><p className="text-xs font-semibold uppercase tracking-widest text-[#a9db76]">{label}</p><h1 className="mt-3 text-4xl font-semibold tracking-tight sm:text-6xl">{title}</h1><p className="mt-4 max-w-2xl leading-7 text-[#c7d3c2]">{desc}</p></header>;}
