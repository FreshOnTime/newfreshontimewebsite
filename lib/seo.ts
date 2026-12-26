import {nationwideArea} from './foodDepartments';
import type { Metadata } from 'next';
import { absoluteUrl, SITE_NAME_LONG } from '@/lib/config/site';

/** Keep editorial text inside its JSON-LD script element. */
export function serializeJsonLd(value: unknown): string {
  return JSON.stringify(value).replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026');
}

export const privateMetadata: Metadata = {
  robots: { index: false, follow: false, googleBot: { index: false, follow: false } },
};

export function pageMetadata({ title, description, path, image, type = 'website', keywords, publishedAt, updatedAt }: {
  title: string; description: string; path: string; image?: string; type?: 'website' | 'article'; keywords?: readonly string[]; publishedAt?:Date|null; updatedAt?:Date|null;
}): Metadata {
  const fullTitle = /fresh\s?pick/i.test(title) ? title : `${title} | FreshPick`;
  const url = absoluteUrl(path);
  const imageUrl = absoluteUrl(image || '/opengraph-image');
  return {
    title: { absolute: fullTitle }, description, keywords: keywords ? [...keywords] : undefined,
    alternates: { canonical: url,types:{'application/rss+xml':absoluteUrl('/feed.xml')} },
    openGraph: { title: fullTitle, description, url, type, siteName: SITE_NAME_LONG, locale: 'en_LK', ...(type==='article'?{...(publishedAt?{publishedTime:publishedAt.toISOString()}:{}),...(updatedAt?{modifiedTime:updatedAt.toISOString()}:{})}:{}), images: [{ url: imageUrl, ...(image ? {} : { width: 1200, height: 630 }), alt: title }] },
    twitter: { card: 'summary_large_image', title: fullTitle, description, images: [imageUrl] },
  };
}

export function catalogueMetadata(path: string, title: string, description: string, query: Record<string, string | string[] | undefined>): Metadata {
  const page = Number(query.page);
  const validPage = Number.isInteger(page) && page > 1 && page <= 100000 ? page : 1;
  const filtered = ['search', 'categoryId', 'supplierId', 'minPrice', 'maxPrice', 'inStock', 'tags', 'sort', 'limit'].some(key => query[key] !== undefined);
  return {
    ...pageMetadata({ path: !filtered && validPage > 1 ? `${path}?page=${validPage}` : path, title: !filtered && validPage > 1 ? `${title} — page ${validPage}` : title, description }),
    ...(filtered ? { robots: { index: false, follow: true, googleBot: { index: false, follow: true } } } : {}),
  };
}

/** Breadcrumbs describe the public page hierarchy, not search rankings. */
export function breadcrumbJsonLd(items: readonly { name: string; path: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map(({name,path},index)=>({
      '@type': 'ListItem', position:index+1, name, item:absoluteUrl(path),
    })),
  };
}

/** Search/filter variants are useful to visitors but should not flood the index. */
export function directoryMetadata(path:string,title:string,description:string,query:{q?:unknown;area?:unknown;town?:unknown;kind?:unknown;type?:unknown;scope?:unknown;specialty?:unknown;page?:unknown;maxPrice?:unknown;dietary?:unknown;sort?:unknown;with?:unknown}):Metadata {
 const filtered=[query.q,Array.isArray(query.area)?query.area:nationwideArea(query.area),Array.isArray(query.town)?query.town:nationwideArea(query.town),query.kind,query.type,query.scope,query.specialty,query.maxPrice,query.dietary,query.sort,query.with].some(v=>Array.isArray(v)||typeof v==='string'&&v.trim()!=='');
 const page=typeof query.page==='string'&&/^\d{1,4}$/.test(query.page)?Math.max(1,Number(query.page)):1;
 return {...pageMetadata({path:!filtered&&page>1?path+'?page='+page:path,title:!filtered&&page>1?title+' — page '+page:title,description}),...(filtered?{robots:{index:false,follow:true,googleBot:{index:false,follow:true}}}:{})};
}
