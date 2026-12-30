import { EditorialHeader } from '@/components/discovery/Editorial';
import {redirect} from 'next/navigation';
import {privateMetadata} from '@/lib/seo';
import {GrowthCustomer} from '@/components/discovery/GrowthWorkspace';
export const dynamic='force-dynamic';
export const metadata={...privateMetadata,title:'Business claims'};
export default async function ClaimsPage({searchParams}:{searchParams:Promise<{prospect?:string}>}){
 const p=await searchParams;
 // Older "Claim this business" links continue into the claim page.
 if(typeof p.prospect==='string'&&/^[-a-zA-Z0-9]{1,120}$/.test(p.prospect))redirect('/claim/listing/'+p.prospect);
 return <div className="fp26-shell pb-10"><EditorialHeader eyebrow="Your account" title="Business claims" description="Submit evidence and track ownership verification."/><GrowthCustomer mode="claims"/></div>;
}
