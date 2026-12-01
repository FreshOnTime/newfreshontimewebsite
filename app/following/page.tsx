import {FollowingFeed} from '@/components/discovery/Following';
import {privateMetadata} from '@/lib/seo';
export const metadata={...privateMetadata,title:'Following'};
export default function FollowingPage(){return <div className="fp26-shell py-10 space-y-6"><h1 className="font-serif text-4xl text-brand-green">Your following feed</h1><FollowingFeed/></div>;}
