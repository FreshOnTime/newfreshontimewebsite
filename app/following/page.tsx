import {FollowingFeed} from '@/components/discovery/Following';
import {privateMetadata} from '@/lib/seo';
export const metadata={...privateMetadata,title:'Following'};
export default function FollowingPage(){return <div className="fp26-shell py-10 space-y-6"><header className="rounded-3xl bg-[#191c19] p-6 text-[#f5f8f0] sm:p-10"><p className="text-[#a9db76] text-sm font-semibold">Your FreshPick</p><h1 className="mt-3 font-heading text-4xl sm:text-5xl">Your following feed</h1><p className="mt-3 text-[#c7d3c2]">The latest offerings, articles and batches from your favourite businesses.</p></header><FollowingFeed/></div>;}
