import { pagePhotos } from '@/lib/pagePhotos';
import Link from 'next/link';
import {pageMetadata} from '@/lib/seo';
import {GrowthHubHeader,WeeklyBusinessCard} from '@/components/discovery/WeeklyDiscovery';
export const dynamic='force-dynamic';
export const metadata=pageMetadata({path:'/business-of-the-week',title:'Business of the Week | Sri Lankan food businesses',description:'Discover a rotating spotlight on a published Sri Lankan food business each week.'});
export default function Page(){return <div className="fp26-shell py-8 space-y-8"><GrowthHubHeader photo={pagePhotos.businessOfTheWeek} label="FreshPick local business" title="Meet the people behind your food." desc="A weekly rotating spotlight on approved, publicly listed food businesses. Find their offerings, story and official contact channels."/><WeeklyBusinessCard/><section className="rounded-2xl border border-border p-6"><h2 className="text-xl font-semibold">Have a food business?</h2><p className="mt-2">Create a public profile and publish your offerings to become discoverable.</p><Link href="/join" className="fp26-action mt-4">List your business</Link></section></div>;}
