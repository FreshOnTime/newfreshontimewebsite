import prisma from '@/lib/prisma';
import {publicMakerWhere,makerItemPath} from '@/lib/makers';
import {MakerItemCard} from '@/components/makers/MakerCards';
import {publicItemSelect} from '@/lib/makerQueries';
import {SectionHeading} from './Editorial';
export async function TrendingShelf({title,intro}:{title:string;intro?:string}){
 try{
  const rows=await prisma.discoveryEvent.groupBy({by:['itemId'],where:{itemId:{not:null},kind:'item_view',createdAt:{gte:new Date(Date.now()-7*86400000)},item:{published:true,moderationBlocked:false,supplier:publicMakerWhere}},_count:{itemId:true},orderBy:{_count:{itemId:'desc'}},take:12});
  const ids=rows.filter(r=>r._count.itemId>=3).flatMap(r=>r.itemId?[r.itemId]:[]);
  if(!ids.length)return null;
  const products=await prisma.makerItem.findMany({where:{id:{in:ids},published:true,moderationBlocked:false,supplier:publicMakerWhere},select:{...publicItemSelect,supplier:{select:{makerHandle:true,name:true,makerTown:true}}}});
  const byId=new Map(products.map(p=>[p.id,p]));
  const ordered=ids.flatMap(id=>{const p=byId.get(id);return p?[p]:[]}).slice(0,8);
  if(!ordered.length)return null;
  return <section className="fp-home-panel fp26-guide-section" data-home-section="trending"><SectionHeading title={title} href="/food-products" label="Discover products"/><p className="fp26-meta mb-4">{intro||'Based on recorded product visits over the past seven days, not sales or endorsements.'}</p><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{ordered.map(p=><MakerItemCard key={makerItemPath(p.supplier.makerHandle,p.slug)} handle={p.supplier.makerHandle} item={p} makerName={p.supplier.name} makerTown={p.supplier.makerTown}/>)}</div></section>;
 }catch{return null;}
}
