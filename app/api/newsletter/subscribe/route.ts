import {NextResponse} from 'next/server';
import {randomBytes,createHash} from 'node:crypto';
import {z} from 'zod';
import prisma from '@/lib/prisma';
import {absoluteUrl} from '@/lib/config/site';
import {isRateLimited,makeKey} from '@/lib/middleware/rateLimiter';
import {newsletterSenderConfigured,sendNewsletterEmail} from '@/lib/newsletterSender';
import {escapeHtml} from '@/lib/newsletterEditorial';
const schema=z.object({email:z.string().trim().toLowerCase().max(254).email(),source:z.enum(['homepage','footer','popup']),consent:z.literal(true)}).strict();
const reply=(body:object,status=200)=>NextResponse.json(body,{status,headers:{'Cache-Control':'no-store'}});
export async function POST(request:Request){
 const ip=request.headers.get('x-forwarded-for')?.split(',')[0]?.trim()||'unknown';
 if(isRateLimited(makeKey('newsletter-confirm-ip',ip),8,600000))return reply({error:'Try again later.'},429);
 const parsed=schema.safeParse(await request.json().catch(()=>null));if(!parsed.success)return reply({error:'Enter a valid email and consent to the weekly newsletter.'},400);
 if(!newsletterSenderConfigured())return reply({error:'Newsletter signup is temporarily unavailable.'},503);
 const {email,source}=parsed.data;
 if(isRateLimited(makeKey('newsletter-confirm-email',createHash('sha256').update(email).digest('hex')),2,3600000))return reply({error:'Try again later.'},429);
 try{
  const existing=await prisma.subscriber.findUnique({where:{email},select:{isActive:true,newsletterConfirmedAt:true}});
  const message='If confirmation is needed, check your inbox for the subscription link.';
  if(existing?.isActive&&existing.newsletterConfirmedAt)return reply({ok:true,message});
  const token=randomBytes(32).toString('base64url'),tokenHash=createHash('sha256').update(token).digest('hex'),expiresAt=new Date(Date.now()+86400000);
  await prisma.newsletterConfirmation.deleteMany({where:{expiresAt:{lt:new Date()}}});
  await prisma.newsletterConfirmation.upsert({where:{email},create:{email,tokenHash,source,expiresAt},update:{tokenHash,source,expiresAt,createdAt:new Date()}});
  const url=absoluteUrl('/newsletter/confirm?token='+encodeURIComponent(token));
  await sendNewsletterEmail({to:email,subject:'Confirm your FreshPick newsletter subscription',html:'<h1>The Good Food Edit</h1><p>Confirm your weekly FreshPick newsletter subscription. If you did not request this, ignore this message.</p><p><a href="'+escapeHtml(url)+'">Confirm subscription</a></p>',text:'Confirm your newsletter subscription: '+url,key:'newsletter-confirm:'+tokenHash});
  return reply({ok:true,message});
 }catch{return reply({error:'Unable to request confirmation. Please try again later.'},503);}
}
