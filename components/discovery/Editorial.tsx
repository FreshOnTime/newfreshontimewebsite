import type { ReactNode } from 'react';
import DiscoveryHero from '@/components/listings/DiscoveryHero';
import Image from 'next/image';
import {findSeasonalMedia} from '@/lib/seasonalMedia';
import {SeasonalPhoto} from './SeasonalPhoto';
import Link from 'next/link';
import {ArrowUpRight,Store,Utensils,ShoppingBasket,CalendarDays,BookOpen} from 'lucide-react';
import {fieldNotes,notePath,type FieldNote} from '@/lib/fieldNotes';
const sections=[{name:'Makers',href:'/makers',icon:Store},{name:'Eat & drink',href:'/eat-drink',icon:Utensils},{name:'Products',href:'/food-products',icon:ShoppingBasket},{name:'Food events',href:'/experiences',icon:CalendarDays},{name:'Journal',href:'/stories',icon:BookOpen}];
export const discoverySections=sections;
export function DiscoveryRail(){return <nav className="fp26-rail" aria-label="Browse FreshPick">{sections.map(({name,href,icon:Icon})=><Link href={href} key={href}><Icon size={19} strokeWidth={1.65} aria-hidden="true"/><span>{name}</span></Link>)}</nav>}
export function EditorialHeader({eyebrow,title,description,photo,alt}:{eyebrow?:ReactNode;title:string;description?:string;photo?:string;alt?:string}){
 if(photo)return <DiscoveryHero eyebrow={eyebrow} title={title} description={description} photo={photo} alt={alt}/>;
 return <header className="fp26-pagehead"><div className="fp26-pagehead-copy">{eyebrow&&<p className="fp26-label">{eyebrow}</p>}<h1>{title}</h1>{description&&<p className="fp26-deck">{description}</p>}</div></header>;
}
export function SectionHeading({title,href,label}:{title:string;href?:string;label?:string}){return <div className="fp26-sectionhead"><h2>{title}</h2>{href&&<Link className="fp26-textlink" href={href}>{label||'Explore'} <ArrowUpRight size={16} aria-hidden="true"/></Link>}</div>}
function notesFor(slugs:string[]){return slugs.flatMap(slug=>{const note=fieldNotes.find(n=>n.slug===slug);return note?[note]:[]})}
export function StoryTile({note,compact=false}:{note:FieldNote;compact?:boolean}){const media=findSeasonalMedia(note.image);return <Link href={notePath(note)} className={'fp26-storytile'+(compact?' fp26-storycompact':'')}><div className="fp26-tilephoto">{media?<SeasonalPhoto media={media} decorative sizes={compact?'(max-width:760px) 120px, 160px':'(max-width:760px) 100vw, 40vw'}/>:<Image src={note.image} alt={note.alt} fill sizes={compact?'(max-width:760px) 120px, 160px':'(max-width:760px) 100vw, 40vw'}/> }</div><div className="fp26-storycopy"><p className="fp26-label">{note.category}</p><h3>{note.title}</h3><p>{note.excerpt}</p><span className="fp26-storylink">Read the guide <ArrowUpRight size={15} aria-hidden="true"/></span></div></Link>}
export function GuideShelf({slugs,heading='From the journal',compact=false}:{slugs:string[];heading?:string;compact?:boolean}){const guides=notesFor(slugs);if(!guides.length)return null;return <section className="fp26-guide-section"><SectionHeading title={heading} href="/stories" label="The journal"/><div className={compact?'fp26-guidecompact':guides.length===1?'fp26-guide-single':'fp26-guidegrid'}>{guides.map(note=><StoryTile key={note.slug} note={note} compact={compact}/>)}</div></section>}
export function DiscoveryChapters({title='The good food guide'}:{title?:string}={}){const [lead,...rest]=notesFor(['a-basket-of-greens','a-table-for-two','the-bread-window','the-price-on-the-jar']);if(!lead)return null;return <section className="fp26-guide-section fp26-lead-section"><SectionHeading title={title} href="/stories" label="All stories"/><div className="fp26-editorial-grid"><StoryTile note={lead}/><div className="fp26-editorial-rail">{rest.map(note=><StoryTile key={note.slug} note={note} compact/>)}</div></div></section>}
