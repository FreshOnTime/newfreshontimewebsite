import Link from 'next/link';
import prisma from '@/lib/prisma';
import {publishedContentWhere} from '@/lib/discoveryContent';
import {groceryDepartmentSlugs,groceryGuideSlugs} from '@/lib/groceryEditorial';
export default async function GroceryGuideLinks({topic}:{topic:string}){
 const slugs=topic==='all'?groceryGuideSlugs:groceryDepartmentSlugs[topic];if(!slugs)return null;
 const rows=await prisma.discoveryContent.findMany({where:{...publishedContentWhere,kind:'guide',slug:{in:[...slugs]}},select:{slug:true,title:true,summary:true}}).catch(()=>[]);
 if(!rows.length)return null;
 return <section className="fp26-guide-section" aria-label="Grocery and produce buying guides"><h2>Make your next food shop easier</h2><div className="fp26-resultgrid">{slugs.flatMap(slug=>{const g=rows.find(r=>r.slug===slug);return g?[<article key={slug} className="fp26-index"><p className="fp26-label">FreshPick editorial</p><h3><Link href={'/guides/'+slug}>{g.title}</Link></h3><p>{g.summary}</p></article>]:[]})}</div></section>;
}
