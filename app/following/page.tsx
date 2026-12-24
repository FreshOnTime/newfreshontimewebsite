import {FollowingFeed} from '@/components/discovery/Following';
import {privateMetadata} from '@/lib/seo';
export const metadata={...privateMetadata,title:'Following'};
export default function FollowingPage(){return <div className="fp26-shell py-10 space-y-6"><header className="rounded-3xl bg-fp-charcoal p-6 text-fp-on-dark sm:p-10"><p className="text-fp-leaf text-sm font-semibold">Your FreshPick</p><h1 className="mt-3 font-heading text-4xl sm:text-5xl">Your following feed</h1><p className="mt-3 text-fp-on-dark-muted">The latest offerings, articles and batches from your favourite businesses.</p></header><FollowingFeed/></div>;}
