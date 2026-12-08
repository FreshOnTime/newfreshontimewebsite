import {NextRequest,NextResponse} from 'next/server';
import {randomBytes,createHash} from 'node:crypto';
import {z} from 'zod';
import prisma from '@/lib/prisma';
import {absoluteUrl} from '@/lib/config/site';
import {isRateLimited,makeKey} from '@/lib/middleware/rateLimiter';
import {newsletterSenderConfigured,sendNewsletterEmail} from '@/lib/newsletterSender';
import {verifyToken} from '@/lib/auth';
import {newsletterConfirmationEmail} from '@/lib/services/lifecycleEmailTemplates';
const schema=z.object({email:z.string().trim().toLowerCase().max(254).email(),source:z.enum(['homepage','footer','popup']),consent:z.literal(true)}).strict();
const reply=(body:object,status=200)=>NextResponse.json(body,{status,headers:{'Cache-Control':'no-store'}});
export async function POST(request:NextRequest){
 const ip=request.headers.get('x-forwarded-for')?.split(',')[0]?.trim()||'unknown';
 if(isRateLimited(makeKey('newsletter-confirm-ip',ip),8,600000))return reply({error:'Try again later.'},429);
 const parsed=schema.safeParse(await request.json().catch(()=>null));if(!parsed.success)return reply({error:'Enter a valid email and consent to the weekly newsletter.'},400);
 const {email,source}=parsed.data;
 if(isRateLimited(makeKey('newsletter-confirm-email',createHash('sha256').update(email).digest('hex')),2,3600000))return reply({error:'Try again later.'},429);
 try{
  const existing=await prisma.subscriber.findUnique({where:{email},select:{isActive:true,newsletterConfirmedAt:true}});
  const message='If you are already subscribed, you are all set. Otherwise, check your inbox for the confirmation link.';
  if(existing?.isActive&&existing.newsletterConfirmedAt){
   const auth=await verifyToken(request);
   const owner=auth?await prisma.user.findUnique({where:{id:auth.userId},select:{email:true,isEmailVerified:true,isBanned:true}}):null;
   if(owner?.isEmailVerified&&!owner.isBanned&&owner.email?.trim().toLowerCase()===email)return reply({ok:true,message:'You are already subscribed to the FreshPick newsletter.',alreadySubscribed:true});
   return reply({ok:true,message});
  }
  if(!newsletterSenderConfigured())return reply({error:'Newsletter signup is temporarily unavailable.'},503);
  const token=randomBytes(32).toString('base64url'),tokenHash=createHash('sha256').update(token).digest('hex'),expiresAt=new Date(Date.now()+86400000);
  await prisma.newsletterConfirmation.deleteMany({where:{expiresAt:{lt:new Date()}}});
  await prisma.newsletterConfirmation.upsert({where:{email},create:{email,tokenHash,source,expiresAt},update:{tokenHash,source,expiresAt,createdAt:new Date()}});
  const url=absoluteUrl('/newsletter/confirm?token='+encodeURIComponent(token));
  await sendNewsletterEmail({to:email,...newsletterConfirmationEmail(url),key:'newsletter-confirm:'+tokenHash});
  return reply({ok:true,message});
 }catch{return reply({error:'Unable to request confirmation. Please try again later.'},503);}
}
