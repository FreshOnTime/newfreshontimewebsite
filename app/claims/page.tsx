import prisma from '@/lib/prisma';
import {publicProspectWhere} from '@/lib/discovery';
import {privateMetadata} from '@/lib/seo';
import {GrowthCustomer} from '@/components/discovery/GrowthWorkspace';
export const dynamic='force-dynamic';
export const metadata={...privateMetadata,title:'Business claims'};
export default async function ClaimsPage({searchParams}:{searchParams:Promise<{prospect?:string}>}){
 const p=await searchParams;const selected=typeof p.prospect==='string'?p.prospect:'';
 const listing=selected?await prisma.discoveryProspect.findFirst({where:{id:selected,...publicProspectWhere},select:{id:true,name:true}}).catch(()=>null):null;
 return <div className="fp26-shell py-10"><GrowthCustomer mode="claims" prospect={listing}/></div>;
}
