import { pagePhotos } from '@/lib/pagePhotos';
import {getPageConfig} from '@/lib/sitePages';
import {DiscoveryDirectory,type DirectoryParams} from '@/components/discovery/Directory';
import {directoryMetadata} from '@/lib/seo';
export const dynamic='force-dynamic';
export async function generateMetadata({searchParams}:{searchParams:Promise<DirectoryParams>}){const c=await getPageConfig('brands');return directoryMetadata('/makers',c.seoTitle,c.seoDescription,await searchParams);}
export default async function MakersPage({searchParams}:{searchParams:Promise<DirectoryParams>}){
 const c=await getPageConfig('brands');
 return <DiscoveryDirectory mode="makers" params={await searchParams} path="/makers" title="Independent brands & makers" description={c.description} eyebrow={c.eyebrow} photo={pagePhotos.makers}/>;
}