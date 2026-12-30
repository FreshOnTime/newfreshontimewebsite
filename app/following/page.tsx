import { EditorialHeader } from '@/components/discovery/Editorial';
import {FollowingFeed} from '@/components/discovery/Following';
import {privateMetadata} from '@/lib/seo';
export const metadata={...privateMetadata,title:'Following'};
export default function FollowingPage(){return <div className="fp26-shell py-10 space-y-6"><EditorialHeader eyebrow="Your FreshPick" title="Your following feed" description="The latest offerings, articles and batches from your favourite businesses."/><FollowingFeed/></div>;}
