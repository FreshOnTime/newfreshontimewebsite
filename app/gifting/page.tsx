import { pagePhotos } from '@/lib/pagePhotos';
import Link from 'next/link';
import {DiscoveryDirectory,type DirectoryParams} from '@/components/discovery/Directory';
import {directoryMetadata} from '@/lib/seo';
export const dynamic='force-dynamic';
export async function generateMetadata({searchParams}:{searchParams:Promise<DirectoryParams>}){return directoryMetadata("/gifting","Food Hampers & Gift Suppliers in Sri Lanka","Discover food hampers, chocolate gifts, tea and corporate food gift creators in Sri Lanka. Confirm pricing and availability directly.",await searchParams);}
export default async function Page({searchParams}:{searchParams:Promise<DirectoryParams>}){
 return <><DiscoveryDirectory mode="gifting" params={await searchParams} path="/gifting" title="Gift suppliers" description="Discover food hampers, chocolate gifts, tea and corporate food gift creators in Sri Lanka. Confirm pricing and availability directly." eyebrow="Curated collection" photo={pagePhotos.gifting}/><div className="fp26-shell flex flex-wrap gap-x-8 pb-12"><Link href="/seasonal/christmas-hampers" className="fp26-textlink">Christmas hampers and seasonal gifts</Link><Link href="/seasonal/corporate-food-gifts" className="fp26-textlink">Corporate food gifts</Link></div></>;
}
