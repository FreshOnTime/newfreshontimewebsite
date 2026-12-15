import {absoluteUrl,SITE_NAME_LONG} from './config/site';
export type EditorialFacts={path:string;title:string;summary:string;publishedAt?:Date|null;updatedAt?:Date|null;sourceUrl?:string|null;additionalSourceUrls?:readonly string[];aliases?:readonly string[];category?:string;image?:string};
const validDate=(value?:Date|null)=>value instanceof Date&&!Number.isNaN(value.getTime())?value.toISOString():undefined;
export function editorialArticle(f:EditorialFacts){
 const published=validDate(f.publishedAt),updated=validDate(f.updatedAt),citations=[...new Set([...(f.sourceUrl?[f.sourceUrl]:[]),...(f.additionalSourceUrls||[])])];
 return {'@context':'https://schema.org','@type':'Article','@id':absoluteUrl(f.path)+'#article',url:absoluteUrl(f.path),headline:f.title,description:f.summary,mainEntityOfPage:{'@id':absoluteUrl(f.path)},author:{'@type':'Organization',name:'FreshPick editorial',url:absoluteUrl('/editorial-policy')},publisher:{'@id':absoluteUrl('/#organization')},inLanguage:'en-LK',...(published?{datePublished:published}:{}),...(updated?{dateModified:updated}:{}),...(citations.length?{citation:citations.length===1?citations[0]:citations}:{}),...(f.category?{articleSection:f.category}:{}),...(f.aliases?.length?{about:{'@type':'Thing',name:f.title,alternateName:[...f.aliases]}}:{}),...(f.image?{image:absoluteUrl(f.image)}:{})};
}
export function xmlText(value:string){return Array.from(value).filter(c=>{const n=c.codePointAt(0)!;return n===9||n===10||n===13||n>=32&&n<=0xD7FF||n>=0xE000&&n<=0xFFFD||n>=0x10000&&n<=0x10FFFF;}).join('').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&apos;');}
export function editorialFeed(entries:readonly EditorialFacts[]){
 const text=xmlText;
 return '<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel><title>'+text(SITE_NAME_LONG+' editorial')+'</title><link>'+text(absoluteUrl('/stories'))+'</link><description>Published Sri Lankan food, culture and comparison guides from FreshPick.</description><language>en-lk</language><atom:link href="'+text(absoluteUrl('/feed.xml'))+'" rel="self" type="application/rss+xml"/>'+entries.map(e=>{const url=text(absoluteUrl(e.path));return '<item><title>'+text(e.title)+'</title><link>'+url+'</link><guid isPermaLink="true">'+url+'</guid><description>'+text(e.summary)+'</description>'+(validDate(e.publishedAt)?'<pubDate>'+e.publishedAt!.toUTCString()+'</pubDate>':'')+(e.category?'<category>'+text(e.category)+'</category>':'')+'</item>';}).join('')+'</channel></rss>';
}

type EventFacts = {
  title: string; summary: string; startsAt: Date | null; endsAt: Date | null;
  location: string; sourceUrl: string;
};

export function editorialEvent(path: string, row: EventFacts, now = new Date()) {
  const startDate = validDate(row.startsAt), endDate = validDate(row.endsAt);
  const address = row.location.trim();
  const [venue, ...area] = address.split(',').map(part => part.trim());
  // The CMS holds one free-text location. Only describe a physical venue
  // when both a name and an area are present. Never infer tickets or prices.
  if (!startDate || !endDate || endDate <= startDate || endDate <= now.toISOString()
    || !venue || !area.some(Boolean) || /^(?:online|virtual|tba|tbc|unknown|https?:)/i.test(venue)) return null;
  return {
    '@context': 'https://schema.org', '@type': 'Event',
    '@id': absoluteUrl(path) + '#event', url: absoluteUrl(path),
    name: row.title, description: row.summary, startDate, endDate,
    location: { '@type': 'Place', name: venue, address },
    ...(row.sourceUrl ? {subjectOf: { '@type': 'WebPage', url: row.sourceUrl }} : {}),
  };
}

/** Connect the visible dish definition to the existing editorial article and site graph. */
export function dishDefinitionGraph(article: ReturnType<typeof editorialArticle>, dish: {path:string;name:string;description:string;aliases:readonly string[]}) {
 const {'@context': context,...articleNode}=article;
 const termId=absoluteUrl(dish.path)+'#term', setId=absoluteUrl('/food-atlas')+'#termset';
 return {'@context':context,'@graph':[
  {...articleNode,about:{'@id':termId}},
  {'@type':'DefinedTerm','@id':termId,name:dish.name,description:dish.description,url:absoluteUrl(dish.path),...(dish.aliases.length?{alternateName:[...dish.aliases]}:{}),inDefinedTermSet:{'@id':setId}},
  {'@type':'DefinedTermSet','@id':setId,name:'FreshPick Sri Lankan Food Atlas',url:absoluteUrl('/food-atlas')},
 ]};
}
