import styles from './HomeCover.module.css';
import Link from 'next/link';
import {ArrowUpRight,MapPin,Rss,BookOpen,Ticket,Store,Search,Sparkles} from 'lucide-react';
const journeys=[
 {title:'Find something to eat',description:'Look for restaurants, cafés, bakeries and food near a town.',icon:MapPin,links:[['Explore places to eat','/eat-drink'],['Find food by town','/discover'],['Compare listed prices','/price-explorer']]},
 {title:'See what’s new',description:'Discover recent products, limited releases and reported serving stops.',icon:Rss,links:[['Browse the FreshPick feed','/food-feed'],['Find limited food drops','/drops'],['See live vendors','/live'],['Fresh this week','/fresh']]},
 {title:'Learn about food',description:'Discover traditional dishes, practical comparisons, healthy ideas and celebrations.',icon:BookOpen,links:[['Explore the Food Atlas','/food-atlas'],['Read food guides','/guides'],['Read the journal','/stories'],['Food traditions','/traditions'],['Events & experiences','/experiences']]},
 {title:'Build your food journey',description:'Remember what you have tried and find something new for next time.',icon:Ticket,links:[['My Food Passport','/food-passport'],['My saved picks','/saved'],['Businesses I follow','/following'],['Get the weekly newsletter','/newsletter']]},
 {title:'Find food products & makers',description:'Explore local food brands, groceries, gifts and independent producers.',icon:Store,links:[['Browse food products','/food-products'],['Discover food businesses','/makers'],['Find food gifts','/gifting'],['Explore food categories','/explore']]},
 {title:'Not sure where to start?',description:'Use a guided search or get inspiration for your next meal or occasion.',icon:Search,links:[['Ask FreshPick','/ask-freshpick'],['Explore the food guide','/food-guide'],['Request food or a quote','/requests']]}
] as const;
export function QuickDiscoveryLinks(){return <nav className={styles.shortcuts} aria-label="Quick discovery shortcuts">
          <Link href="/discover"><MapPin size={16} />Near you</Link>
          <Link href="/food-feed"><Rss size={16} />What’s new</Link>
          <Link href="/ask-freshpick"><Sparkles size={16} />Ask FreshPick</Link>
        </nav>}
export default function StartHere(){return <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3" data-discovery-start>{journeys.map(({title,description,icon:Icon,links})=><article key={title} className="min-w-0 rounded-2xl border border-white/15 bg-[#242a24] p-4 sm:p-5"><div className="flex items-start gap-3"><Icon className="shrink-0 text-[#a9db76]" size={24} aria-hidden="true"/><div className="min-w-0"><h3 className="text-lg font-semibold text-[#f5f8f0]">{title}</h3><p className="mt-1 text-sm leading-6 text-[#c7d3c2]">{description}</p></div></div><ul className="mt-3 divide-y divide-white/10">{links.map(([label,href],i)=><li key={href}><Link href={href} className={i===0?'flex min-h-11 items-center justify-between gap-2 rounded-lg bg-[#a9db76] px-3 py-2 font-semibold text-[#202e28] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2':'flex min-h-11 items-center justify-between gap-2 px-2 py-2 text-sm text-[#f5f8f0] hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2'}>{label}<ArrowUpRight size={15} className="shrink-0" aria-hidden="true"/></Link></li>)}</ul></article>)}</div>;}
