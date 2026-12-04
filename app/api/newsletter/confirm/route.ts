import {absoluteUrl} from '@/lib/config/site';
import {unsubscribeToken} from '@/lib/newsletterTokens';
import {newsletterWelcomeEmail} from '@/lib/services/lifecycleEmailTemplates';
import {NextResponse} from 'next/server';
import {createHash} from 'node:crypto';
import {z} from 'zod';
import prisma from '@/lib/prisma';
const reply=(body:object,status=200)=>NextResponse.json(body,{status,headers:{'Cache-Control':'no-store'}});
export async function POST(request:Request){
 const parsed=z.object({token:z.string().regex(/^[A-Za-z0-9_-]{43}$/)}).strict().safeParse(await request.json().catch(()=>null));if(!parsed.success)return reply({error:'Invalid confirmation link.'},400);
 const tokenHash=createHash('sha256').update(parsed.data.token).digest('hex');
 try{
  const confirmed=await prisma.$transaction(async tx=>{
   const row=await tx.newsletterConfirmation.findUnique({where:{tokenHash}});
   if(!row||row.expiresAt<=new Date())return false;
   const consumed=await tx.newsletterConfirmation.deleteMany({where:{tokenHash,expiresAt:{gt:new Date()}}});if(!consumed.count)return false;
   const existing=await tx.subscriber.findUnique({where:{email:row.email}});
   // A second pending request may have been issued before the first confirmation.
   if(existing?.isActive&&existing.newsletterConfirmedAt)return true;
   const now=new Date();
   const subscriber=existing?await tx.subscriber.update({where:{id:existing.id},data:{isActive:true,newsletterConfirmedAt:now,subscribedAt:now,unsubscribedAt:null,source:row.source,...(!existing.isActive?{unsubscribeVersion:{increment:1}}:{})}}):await tx.subscriber.create({data:{email:row.email,source:row.source,newsletterConfirmedAt:now}});
   const link=absoluteUrl('/newsletter/unsubscribe?token='+encodeURIComponent(unsubscribeToken(subscriber.id,subscriber.unsubscribeVersion)));
   const template=newsletterWelcomeEmail(link,true),dedupeKey='newsletter-confirmed-welcome:'+subscriber.id+':'+subscriber.unsubscribeVersion;
   await tx.emailOutbox.upsert({where:{dedupeKey},create:{recipient:subscriber.email,...template,dedupeKey},update:{}});
   return true;
  },{isolationLevel:'Serializable'});
  return confirmed?reply({ok:true,message:'You are subscribed to The Good Food Edit.'}):reply({error:'This confirmation link expired or was already used.'},410);
 }catch{return reply({error:'Unable to confirm subscription. Please retry.'},503);}
}
