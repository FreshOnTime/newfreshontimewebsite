import {Prisma} from '@prisma/client';
import {requireAuth} from '@/lib/auth';
import {validateOrigin,checkRateLimit} from '@/lib/middleware/adminAuth';
import prisma from '@/lib/prisma';
import {preferenceFlags,nextPreferenceDates,preferenceInput} from '@/lib/discoveryAlertPreferences';
export const dynamic='force-dynamic';
const reply=(body:unknown,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'private, no-store'}});
export const GET=requireAuth(async req=>{
 const userId=req.user!.userId;
 try{return reply({accountId:userId,preferences:preferenceFlags(await prisma.discoveryNotificationPreference.findUnique({where:{userId}}))});}
 catch{return reply({error:'Discovery alert preferences are temporarily unavailable.'},503);}
});
export const PUT=requireAuth(async req=>{
 const userId=req.user!.userId;
 if(!validateOrigin(req))return reply({error:'Invalid request origin.'},403);
 if(!checkRateLimit('discovery-alert-pref:'+userId,30,60000))return reply({error:'Too many changes.'},429);
 const parsed=preferenceInput.safeParse(await req.json().catch(()=>null));
 if(!parsed.success)return reply({error:'Invalid alert preferences.'},400);
 if(parsed.data.accountId!==userId)return reply({error:'Your account changed. Reload and try again.'},409);
 try{
  const row=await prisma.$transaction(async tx=>{
   const old=await tx.discoveryNotificationPreference.findUnique({where:{userId}});
   const dates=nextPreferenceDates(parsed.data.preferences,old,new Date());
   return tx.discoveryNotificationPreference.upsert({where:{userId},create:{userId,...dates},update:dates});
  },{isolationLevel:Prisma.TransactionIsolationLevel.Serializable});
  return reply({accountId:userId,preferences:preferenceFlags(row)});
 }catch(error){
  if(error instanceof Prisma.PrismaClientKnownRequestError&&error.code==='P2034')return reply({error:'Preferences changed. Please retry.'},409);
  return reply({error:'Unable to save alert preferences.'},503);
 }
});
