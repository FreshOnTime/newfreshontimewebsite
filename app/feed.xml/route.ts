import {christmasTradition as christmas} from '@/lib/christmasTradition';
import prisma from '@/lib/prisma';
import {contentPath,publishedContentWhere} from '@/lib/discoveryContent';
import {fieldNotes,notePath} from '@/lib/fieldNotes';
import {editorialFeed} from '@/lib/editorialSearch';
export const dynamic='force-dynamic';
export async function GET(){
 try{
  const rows=await prisma.discoveryContent.findMany({where:{...publishedContentWhere,kind:{in:['dish','tradition','guide']}},select:{kind:true,slug:true,title:true,summary:true,category:true,publishedAt:true},orderBy:[{publishedAt:'desc'},{slug:'asc'}],take:50});
  return new Response(editorialFeed([{path:christmas.path,title:christmas.title,summary:christmas.summary,category:christmas.category},...fieldNotes.filter(n=>n.reviewed).map(n=>({path:notePath(n),title:n.title,summary:n.excerpt,category:n.category})),...rows.filter(r=>contentPath(r.kind,r.slug)!==christmas.path).map(r=>({...r,path:contentPath(r.kind,r.slug)}))]),{headers:{'Content-Type':'application/rss+xml; charset=utf-8','Cache-Control':'public, max-age=300, s-maxage=900'}});
 }catch{
  return new Response('Editorial feed temporarily unavailable',{status:503,headers:{'Cache-Control':'no-store','Retry-After':'300'}});
 }
}
