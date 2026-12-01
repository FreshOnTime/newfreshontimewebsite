import prisma from '@/lib/prisma';
import {publicMakerWhere} from '@/lib/makers';
import {privateMetadata} from '@/lib/seo';
import {GrowthCustomer} from '@/components/discovery/GrowthWorkspace';
export const dynamic='force-dynamic';
export const metadata={...privateMetadata,title:'Food requests'};
export default async function RequestsPage({searchParams}:{searchParams:Promise<{supplier?:string;kind?:string}>}){
 const p=await searchParams;
 const businesses=await prisma.supplier.findMany({where:publicMakerWhere,select:{id:true,name:true,makerTown:true},orderBy:{name:'asc'},take:200}).catch(()=>[]);
 return <div className="fp26-shell py-10"><GrowthCustomer mode="requests" businesses={businesses} selected={typeof p.supplier==='string'?p.supplier:''} wholesale={p.kind==='wholesale'}/></div>;
}
