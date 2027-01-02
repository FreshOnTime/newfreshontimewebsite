import { transactionalKey } from '@/lib/services/transactionalSender';
import {NextResponse} from 'next/server';
import prisma from '@/lib/prisma';
import {requireAdminSimple,validateOrigin,checkRateLimit,logAuditAction} from '@/lib/middleware/adminAuth';
import {supportEmailInput,supportEmailTemplate,supportEmailKey,supportEmailFingerprint} from '@/lib/supportEmail';
import {processEmailOutbox} from '@/lib/services/emailOutboxService';
const reply=(body:unknown,status=200)=>NextResponse.json(body,{status,headers:{'Cache-Control':'private, no-store'}});
export const POST=requireAdminSimple(async request=>{
 if(!validateOrigin(request))return reply({error:'Invalid request origin'},403);
 const parsed=supportEmailInput.safeParse(await request.json().catch(()=>null));if(!parsed.success)return reply({error:'Check the recipient, subject, message and confirmation.'},400);
 const input=parsed.data,admin=request.user!.userId;
 if(!checkRateLimit('support-email:'+admin,10,600000))return reply({error:'Too many support emails. Try again shortly.'},429);
 if(!transactionalKey() && (!process.env.SENDGRID_API_KEY||!process.env.SENDGRID_FROM_EMAIL))return reply({error:'Transactional email sender is not configured.'},503);
 const enquiry=input.enquiryId?await prisma.contactEnquiry.findUnique({where:{id:input.enquiryId},select:{email:true}}):null;
 const account=input.recipientId?await prisma.user.findFirst({where:{id:input.recipientId,isBanned:false,isEmailVerified:true},select:{email:true}}):null;
 const to=enquiry?.email||account?.email;
 if(!to)return reply({error:'No eligible recipient. For unverified accounts, use the support enquiry or in-app message.'},404);
 if(to.trim().toLowerCase()!==input.expectedEmail)return reply({error:'The recipient email changed. Refresh before sending.'},409);
 const prefix=supportEmailKey(admin,input.submissionId),fingerprint=supportEmailFingerprint(to,input.subject,input.content),dedupeKey=prefix+':'+fingerprint;
 // The primary key depends on the send intent ID, not the contents. A replay with
 // different content cannot create another email, even after the outbox body is cleared.
 const id=prefix;
 const created=await prisma.emailOutbox.createMany({data:[{id,dedupeKey,recipient:to,...supportEmailTemplate(input.subject,input.content)}],skipDuplicates:true});
 const row=await prisma.emailOutbox.findUnique({where:{id},select:{id:true,dedupeKey:true,status:true}});
 if(!row||row.dedupeKey!==dedupeKey)return reply({error:'This send reference belongs to a different message. Start a new message.'},409);
 if(created.count)await logAuditAction(admin,'support_email_queued','user',input.recipientId,undefined,{enquiryId:input.enquiryId||null,reference:id},request);
 if(row.status==='pending')try{await processEmailOutbox(1,row.id);}catch{ /* Durable queue remains available to the worker. */ }
 const current=await prisma.emailOutbox.findUnique({where:{id},select:{status:true}});
 return reply({ok:true,status:current?.status||row.status,reference:id},created.count?201:200);
});
