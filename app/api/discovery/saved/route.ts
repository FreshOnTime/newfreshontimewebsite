import {Prisma} from '@prisma/client';
import {requireAuth} from '@/lib/auth';
import {validateOrigin,checkRateLimit} from '@/lib/middleware/adminAuth';
import prisma from '@/lib/prisma';
import {MAX_SAVED,savedMutation} from '@/lib/savedDiscovery';

export const dynamic='force-dynamic';
const headers={'Cache-Control':'private, no-store'};
const reply=(body:unknown,status=200)=>Response.json(body,{status,headers});
const select={href:true,title:true,kind:true} as const;
const orderBy=[{createdAt:'desc' as const},{href:'asc' as const}];
export const GET=requireAuth(async req=>{
 const userId=req.user!.userId;
 try{return reply({accountId:userId,picks:await prisma.savedDiscovery.findMany({where:{userId},select,orderBy,take:MAX_SAVED})});}
 catch(error){console.error('Saved discovery read failed',error instanceof Error?error.name:'unknown');return reply({error:'Saved picks are temporarily unavailable.'},503);}
});
export const PUT=requireAuth(async req=>{
 const userId=req.user!.userId;
 if(!validateOrigin(req))return reply({error:'Invalid request origin.'},403);
 if(!checkRateLimit('saved-discovery:'+userId,120,60000))return reply({error:'Too many changes. Try again shortly.'},429);
 const parsed=savedMutation.safeParse(await req.json().catch(()=>null));
 if(!parsed.success)return reply({error:'Invalid saved pick.'},400);
 const input=parsed.data;
 if(input.accountId!==userId)return reply({error:'Your account changed. Reload and try again.'},409);
 try{
  const result=await prisma.$transaction(async tx=>{
   if(input.action==='remove')await tx.savedDiscovery.deleteMany({where:{userId,href:input.href}});
   else{
    const unique=[...new Map((input.action==='save'?[input.pick]:input.picks).map(p=>[p.href,p])).values()];
    const existing=await tx.savedDiscovery.findMany({where:{userId},select:{href:true},take:MAX_SAVED});
    const known=new Set(existing.map(p=>p.href));
    const additions=unique.filter(p=>!known.has(p.href));
    if(existing.length+additions.length>MAX_SAVED)return null;
    if(additions.length)await tx.savedDiscovery.createMany({data:additions.map(p=>({...p,userId})),skipDuplicates:true});
   }
   return tx.savedDiscovery.findMany({where:{userId},select,orderBy,take:MAX_SAVED});
  },{isolationLevel:Prisma.TransactionIsolationLevel.Serializable});
  return result===null?reply({error:'Your collection is full. Remove a few picks first.'},409):reply({accountId:userId,picks:result});
 }catch(error){
  if(error instanceof Prisma.PrismaClientKnownRequestError&&error.code==='P2034')return reply({error:'Your collection changed. Please retry.'},409);
  console.error('Saved discovery write failed',error instanceof Error?error.name:'unknown');return reply({error:'Unable to save your changes. Please retry.'},503);
 }
});
