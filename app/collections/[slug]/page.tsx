import Link from 'next/link';
import {notFound} from 'next/navigation';
import prisma from '@/lib/prisma';
import {publicMakerWhere,makerItemPath} from '@/lib/makers';
import {publicProspectWhere} from '@/lib/discovery';
import {privateMetadata} from '@/lib/seo';
import {shareToken} from '@/lib/discoveryCollections';
export const dynamic='force-dynamic';
export const metadata={...privateMetadata,title:'Shared food collection',referrer:'no-referrer' as const};
export default async function SharedCollection({params}:{params:Promise<{slug:string}>}){
 const {slug:token}=await params;if(!shareToken.safeParse(token).success)notFound();
 const collection=await prisma.discoveryCollection.findFirst({where:{shareToken:token,user:{isBanned:false}},select:{title:true,hrefs:true}});
 if(!collection)notFound();
 const handles:string[]=[],items:{handle:string;slug:string}[]=[],places:string[]=[];
 for(const href of collection.hrefs.slice(0,50)){
  const a=href.split('/');
  if(a[1]==='makers'&&a.length===3)handles.push(a[2]);
  else if(a[1]==='makers'&&a[3]==='items'&&a.length===5)items.push({handle:a[2],slug:a[4]});
  else if(a[1]==='places'&&a.length===3)places.push(a[2]);
 }
 const [businesses,products,prospects]=await Promise.all([
  prisma.supplier.findMany({where:{...publicMakerWhere,makerHandle:{in:handles}},select:{name:true,makerHandle:true}}),
  items.length?prisma.makerItem.findMany({where:{published:true,moderationBlocked:false,supplier:publicMakerWhere,OR:items.map(x=>({slug:x.slug,supplier:{makerHandle:x.handle}}))},select:{name:true,slug:true,supplier:{select:{makerHandle:true}}}}):Promise.resolve([]),
  prisma.discoveryProspect.findMany({where:{...publicProspectWhere,id:{in:places}},select:{id:true,name:true}}),
 ]);
 const visible=new Map<string,string>();
 for(const b of businesses)if(b.makerHandle)visible.set('/makers/'+b.makerHandle,b.name);
 for(const p of products)visible.set(makerItemPath(p.supplier.makerHandle,p.slug),p.name);
 for(const p of prospects)visible.set('/places/'+p.id,p.name);
 return <div className="fp26-shell py-10 space-y-6"><header className="fp-growth-hero p-6"><p className="fp26-label">Shared FreshPick collection</p><h1 className="font-serif text-4xl break-words">{collection.title}</h1><p>Public food businesses and products selected by a FreshPick member.</p></header><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{collection.hrefs.flatMap(href=>visible.has(href)?[<Link key={href} href={href} className="border rounded-xl p-5 font-semibold break-words">{visible.get(href)}</Link>]:[])}</div>{!visible.size&&<p>No public businesses or products are available in this collection.</p>}<Link href="/discover" className="fp26-action">Explore FreshPick</Link></div>;
}
