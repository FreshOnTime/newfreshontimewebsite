import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { verifyToken } from '@/lib/auth';
import { businessSpecialties } from '@/lib/businessSpecialties';
import { withRateLimit } from '@/lib/utils/rateLimit';
import { onboardingDraftSchema,isBusinessApplicant,offeringsFromSpecialties } from '@/lib/businessOnboarding';
const reply=(data:unknown,status=200)=>NextResponse.json(data,{status,headers:{'Cache-Control':'private, no-store'}});
async function owner(request:NextRequest){
 const auth=await verifyToken(request);
 if(!auth)return null;
 return prisma.user.findUnique({where:{id:auth.userId},select:{id:true,role:true,secondaryRoles:true,isBanned:true,businessOnboardingDraft:true,supplier:{select:{name:true,applicationStatus:true,applicantFeedback:true,reviewVersion:true,businessType:true,offeringModel:true,businessSpecialties:true,businessOfferingLabels:true,makerTown:true,city:true,phone:true}}}});
}
export async function GET(request:NextRequest){
 const user=await owner(request);
 if(!user||user.isBanned)return reply({error:'Sign in to continue'},401);
 if(!isBusinessApplicant(user.role,user.secondaryRoles))return reply({error:'Use a regular member account to register a business'},403);
 const supplier=user.supplier;
 if(supplier&&!['pending','rejected'].includes(supplier.applicationStatus))return reply({error:'This application has already been reviewed. Return to your dashboard.'},409);
 if(supplier){
  const categories=businessSpecialties.filter(s=>supplier.businessSpecialties.includes(s));
  const fallback=offeringsFromSpecialties(categories);
  const matched=supplier.businessOfferingLabels.map(label=>({label,category:fallback.find(o=>o.label.toLowerCase()===label.toLowerCase())?.category??null}));
  const offerings=[...matched,...fallback.filter(o=>!matched.some(m=>m.category===o.category))].slice(0,8);
  const draft=onboardingDraftSchema.safeParse(user.businessOnboardingDraft);
  return reply({feedback:supplier.applicationStatus==='rejected'?supplier.applicantFeedback:null,draft:draft.success&&draft.data.reviewVersion===supplier.reviewVersion?draft.data:{name:supplier.name,type:supplier.businessType,offeringModel:supplier.offeringModel,offerings,town:supplier.makerTown||supplier.city||'',phone:supplier.phone,step:3,reviewVersion:supplier.reviewVersion}});
 }
 return reply({draft:user.businessOnboardingDraft});
}
async function saveDraft(request:NextRequest){
 const user=await owner(request);
 if(!user||user.isBanned)return reply({error:'Sign in to continue'},401);
 if(!isBusinessApplicant(user.role,user.secondaryRoles))return reply({error:'Use a regular member account to register a business'},403);
 const parsed=onboardingDraftSchema.safeParse(await request.json().catch(()=>null));
 if(!parsed.success)return reply({error:'Check your draft details'},400);
 if(user.supplier&&(!['pending','rejected'].includes(user.supplier.applicationStatus)||parsed.data.reviewVersion!==user.supplier.reviewVersion))return reply({error:'Your application changed. Refresh before saving.'},409);
 await prisma.user.update({where:{id:user.id},data:{businessOnboardingDraft:JSON.parse(JSON.stringify(parsed.data))}});
 return reply({saved:true});
}

export const PUT=withRateLimit(saveDraft,'general');
