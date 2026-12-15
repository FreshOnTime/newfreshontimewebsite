import Image from 'next/image';
import {findSeasonalMedia} from '@/lib/seasonalMedia';
import {SeasonalPhoto} from '@/components/discovery/SeasonalPhoto';
import {SeasonalPhotoCredit} from '@/components/discovery/SeasonalPhotoCredit';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { fieldNotes, notePath } from '@/lib/fieldNotes';
import { absoluteUrl } from '@/lib/config/site';
import {editorialArticle} from '@/lib/editorialSearch';
import { pageMetadata,serializeJsonLd,breadcrumbJsonLd } from '@/lib/seo';
import { GuideShelf } from '@/components/discovery/Editorial';
import { ShareDiscovery } from '@/components/discovery/ShareDiscovery';
import { SavePick } from '@/components/makers/SavedPicks';

type Props = { params: Promise<{ slug: string }> };
export const generateStaticParams = () => fieldNotes.map(({ slug }) => ({ slug }));
export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const note = fieldNotes.find(n => n.slug === slug);
  return note ? pageMetadata({ path: notePath(note), title: note.title, description: note.excerpt, type: 'article', image: note.image,updatedAt:note.reviewed?new Date(note.reviewed+'T00:00:00+05:30'):undefined }) : {robots:{index:false}};
}
export default async function FieldNotePage({ params }: Props) {
  const { slug } = await params;
  const note = fieldNotes.find(n => n.slug === slug);
  if (!note) notFound();
  const seasonalPhoto=findSeasonalMedia(note.image);
  return <div className="fp26-shell"><script type="application/ld+json" dangerouslySetInnerHTML={{__html:serializeJsonLd(editorialArticle({path:notePath(note),title:note.title,summary:note.excerpt,image:note.image,category:note.category,updatedAt:note.reviewed?new Date(note.reviewed+'T00:00:00+05:30'):undefined,additionalSourceUrls:note.sources?.map(s=>s.url)}))}}/><article className="fp-premium-article"><script type="application/ld+json" dangerouslySetInnerHTML={{__html:serializeJsonLd(breadcrumbJsonLd([{name:"Journal",path:"/stories"},{name:note.title,path:notePath(note)}]))}}/>
    <header className="fp26-article-title fp-premium-article-head"><Link className="fp26-label" href="/stories">Journal / {note.category}</Link><h1>{note.title}</h1><p className="fp26-deck">{note.excerpt}</p><div className="fp26-byline"><span><Link href="/editorial-policy">FreshPick editorial</Link> · {Math.max(1,Math.ceil(note.sections.map(([,body])=>body).join(' ').trim().split(/\s+/).length/220))} min read</span>{note.reviewed&&<span>Reviewed <time dateTime={note.reviewed}>{note.reviewed}</time></span>}<SavePick href={notePath(note)} title={note.title} kind="Field note"/><ShareDiscovery title={note.title} url={absoluteUrl(notePath(note))}/></div></header>
    <div className="fp26-article-photo">{seasonalPhoto?<SeasonalPhoto media={seasonalPhoto} priority sizes="(max-width:760px) 100vw, 1040px"/>:<Image src={note.image} alt={note.alt} fill priority sizes="(max-width:760px) 100vw, 1040px"/>}</div>{seasonalPhoto&&<p className="fp-seasonal-article-credit"><SeasonalPhotoCredit media={seasonalPhoto}/></p>}
    <div className="fp26-reading fp-premium-reading"><nav className="fp-article-contents" aria-label="In this article"><p>In this article</p>{note.sections.map(([heading],i)=><a key={i} href={"#section-"+i}>{heading}</a>)}</nav>{note.sections.map(([heading,body],i)=><section id={"section-"+i} key={heading}><h2>{heading}</h2><p>{body}</p></section>)}{note.sources&&<section><h2>Sources &amp; further reading</h2><p>Editorial research, not personal visits or verified availability. Some current offers were accessible only through search-index excerpts. Confirm details directly.</p><ul>{note.sources.map(s=><li key={s.url}><a href={s.url} target="_blank" rel="noopener noreferrer">{s.name}</a></li>)}</ul></section>}<div className="mt-8"><Link className="fp26-action" href={("destination" in note&&typeof note.destination==="string")?note.destination:`/makers?kind=${encodeURIComponent(note.kind)}`}>Continue exploring</Link></div></div>
  </article><GuideShelf slugs={fieldNotes.filter(n=>n.slug!==slug&&(!note.seasonalTopic||!!n.seasonalTopic)).slice(0,2).map(n=>n.slug)} heading="Keep reading" compact/></div>;
}