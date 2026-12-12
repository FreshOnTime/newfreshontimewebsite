import { notFound } from 'next/navigation';
import { editorialHref, editorialPage } from './editorialListing';
import { collectionJsonLd } from './searchDiscovery';
import { directoryMetadata } from './seo';

type IndexQuery = Parameters<typeof directoryMetadata>[3];
type Config = { title: string; description: string; seoTitle: string; seoDescription: string };

// The UI clamps stale page numbers for interactive filters. Public, indexable
// pages must never serve the last page under an arbitrary canonical URL.
export function editorialIndex<T>(
  path: string, config: Config, query: IndexQuery, entries: readonly T[],
  link: (entry: T) => { name: string; path: string },
) {
  const paging = editorialPage(entries, query.page);
  const metadata = directoryMetadata(path, config.seoTitle, config.seoDescription, query);
  if (metadata.robots) return { metadata, paging, schema: null };
  if (typeof query.page === 'string' && /^\d+$/.test(query.page) && Number(query.page) > paging.pages) {
    notFound();
  }
  const canonical = editorialHref(path, {}, paging.page);
  const schema = collectionJsonLd(canonical, config.title, config.description, paging.entries.map(link));
  return { metadata, paging, schema };
}
