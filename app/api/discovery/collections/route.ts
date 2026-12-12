import {Prisma} from '@prisma/client';
import {randomBytes} from 'node:crypto';
import prisma from '@/lib/prisma';
import {requireAuth} from '@/lib/auth';
import {validateOrigin,checkRateLimit} from '@/lib/middleware/adminAuth';
import {collectionAction,MAX_COLLECTIONS} from '@/lib/discoveryCollections';
export const dynamic='force-dynamic';
const reply=(body:unknown,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'private, no-store'}});
const select={id:true,title:true,hrefs:true,shareToken:true,updatedAt:true} as const;
export const GET=requireAuth(async req=>{
 const userId=req.user!.userId;
 try{return reply({accountId:userId,collections:await prisma.discoveryCollection.findMany({where:{userId},select,orderBy:[{createdAt:'desc'},{id:'asc'}],take:MAX_COLLECTIONS})});}catch{return reply({error:'Collections unavailable.'},503);}
});
export const POST=requireAuth(async req=>{
 const userId=req.user!.userId;
 if(!validateOrigin(req))return reply({error:'Invalid origin'},403);
 if(!checkRateLimit('collections:'+userId,60,60000))return reply({error:'Too many changes'},429);
 const parsed=collectionAction.safeParse(await req.json().catch(()=>null));if(!parsed.success)return reply({error:'Invalid collection.'},400);
 const d=parsed.data;if(d.accountId!==userId)return reply({error:'Account changed.'},409);
 try{
  const ok=await prisma.$transaction(async tx=>{
   if(d.action==='create'||d.action==='update'){
    const count=await tx.savedDiscovery.count({where:{userId,href:{in:d.hrefs}}});
    if(count!==d.hrefs.length)return false;
   }
   if(d.action==='create'){
    if(await tx.discoveryCollection.count({where:{userId}})>=MAX_COLLECTIONS)return false;
    await tx.discoveryCollection.create({data:{userId,title:d.title,hrefs:d.hrefs}});return true;
   }
   const where={id:d.id,userId,updatedAt:new Date(d.version)};
   if(d.action==='delete')return (await tx.discoveryCollection.deleteMany({where})).count===1;
   // Reset the poll with every share token change, including edits and revocations.
   const data=d.action==='share'?{shareToken:d.enabled?randomBytes(32).toString('hex'):null}:{title:d.title,hrefs:d.hrefs,shareToken:null};
   if(!(await tx.discoveryCollection.updateMany({where,data})).count)return false;
   await tx.collectionVote.deleteMany({where:{collectionId:d.id}});
   return true;
  },{isolationLevel:Prisma.TransactionIsolationLevel.Serializable});
  return ok?reply({ok:true}):reply({error:'Collection changed, limit reached, or a saved item is missing. Refresh.'},409);
 }catch{return reply({error:'Unable to save collection.'},503);}
});
