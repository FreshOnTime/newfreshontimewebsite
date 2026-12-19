import { z } from 'zod';
import { requireAuth } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { validateOrigin, checkRateLimit } from '@/lib/middleware/adminAuth';
import { growthReply as reply } from '@/lib/growthAccess';
import { enquiryReference } from '@/lib/contactEnquiries';

const input = z.object({accountId:z.string(),confirm:z.literal(true)}).strict();
const select = { id:true, status:true, createdAt:true } as const;
const receipt = (row: {id:string;status:string;createdAt:Date} | null) =>
  reply({request:row && {reference:enquiryReference(row.id),status:row.status,createdAt:row.createdAt}});

export const GET = requireAuth(async req => {
  const submissionId = 'privacy-delete:'+req.user!.userId;
  try { return receipt(await prisma.contactEnquiry.findUnique({where:{submissionId},select})); }
  catch { return reply({error:'Could not retrieve your request.'},503); }
});

export const POST = requireAuth(async req => {
  const userId=req.user!.userId;
  if (!validateOrigin(req)) return reply({error:'Invalid origin.'},403);
  if (!checkRateLimit('privacy-delete:'+userId,5,60000)) return reply({error:'Retry in a minute.'},429);
  const data=input.safeParse(await req.json().catch(()=>null));
  if (!data.success || data.data.accountId!==userId) return reply({error:'Check your account and confirm the request.'},400);
  try {
    const owner=await prisma.user.findFirst({where:{id:userId,isBanned:false,isEmailVerified:true},select:{firstName:true,email:true}});
    if (!owner?.email) return reply({error:'Verify your email first or contact support for help.'},403);
    const submissionId='privacy-delete:'+userId;
    const row=await prisma.contactEnquiry.upsert({
      where:{submissionId}, select, update:{},
      create:{
        submissionId, email:owner.email, name:owner.firstName.slice(0,100), subject:'Account data deletion request',
        message:'Please review deletion of my account data.', source:'support', type:'issue', priority:'high',
        internalNotes:'Signed-in request for account '+userId+'. Verify identity and retention obligations before action. Record the outcome and notify the requester before closing.',
      },
    });
    return receipt(row);
  } catch { return reply({error:'Could not submit the request. Please retry.'},503); }
});
