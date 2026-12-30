import DiscoveryHero from '@/components/listings/DiscoveryHero';
import { pagePhotos } from '@/lib/pagePhotos';
import {FreshProductShelf} from '@/components/discovery/FreshShelves';
import {parseFreshPage} from '@/lib/freshPagination';
import Link from 'next/link';
import {directoryMetadata} from '@/lib/seo';
export const dynamic='force-dynamic';
export async function generateMetadata({searchParams}:{searchParams:Promise<{page?:string|string[]}>}){return directoryMetadata('/fresh','New Local Products in Sri Lanka','Explore products added to FreshPick in the past seven days. Contact independent food businesses directly.',await searchParams);}
export default async function FreshPage({searchParams}:{searchParams:Promise<{page?:string|string[]}>}){const page=parseFreshPage((await searchParams).page);return <div className="fp26-shell py-10"><DiscoveryHero title="Fresh this week" description="New discoveries appear here when approved businesses publish products. Browse the full product catalogue for more choices, or follow local makers to hear about future launches." photo={pagePhotos.fresh}/><nav aria-label="More food discoveries" className="flex flex-wrap gap-4 mb-6"><Link className="fp26-textlink" href="/food-products">All products</Link><Link className="fp26-textlink" href="/makers">Local businesses</Link><Link className="fp26-textlink" href="/seasonal">Seasonal guides</Link></nav><FreshProductShelf title="Recently added products" full page={page}/></div>;}
