import { randomUUID } from 'node:crypto';
import { Prisma } from '@prisma/client';
import { z } from 'zod';
import { parsePhoneNumberFromString } from 'libphonenumber-js';
import prisma from '@/lib/prisma';
import { requireAdminSimple, validateOrigin } from '@/lib/middleware/adminAuth';
import { adminDataError } from '@/lib/adminApiErrors';
import { offeringModels, sellsProducts, serviceLabels, servicesOnlyMessage } from '@/lib/offeringModel';
import { businessTypes, officialHttps } from '@/lib/businessTypes';
import { businessMediaSource } from '@/lib/businessMedia';
import { publicEmail, resolveMakerContacts } from '@/lib/makerContacts';
import { fulfilmentOptions, makerKinds, makerImageSrc } from '@/lib/makers';

const headers={'Cache-Control':'private, no-store'};
const reply=(body:unknown,status=200)=>Response.json(body,{status,headers});
const id=z.string().min(1).max(120);
const version=z.string().datetime();
const name=z.string().trim().min(2).max(200);
const handle=z.string().trim().min(3).max(50).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const phone=z.string().trim().max(32).refine(v=>!v||!!parsePhoneNumberFromString(v,'LK')?.isValid(),'Enter a valid phone number');
const email=z.string().trim().max(254).refine(v=>!v||!!publicEmail(v),'Invalid email');
const web=(host?:string)=>z.string().trim().max(2048).refine(v=>!v||!!officialHttps(v,host),'Invalid HTTPS link');
const media=z.string().trim().max(2048).refine(v=>!v||!!businessMediaSource(v),'Invalid image URL');
const itemMedia=z.string().trim().max(2048).refine(v=>!v||!!makerImageSrc(v),'Invalid item image URL');
const normalize=(v:string)=>v?parsePhoneNumberFromString(v,'LK')!.number:null;
const profile=z.object({action:z.literal('profile'),id,version,name,contactName:name,phone,email,handle,
 businessType:z.enum(businessTypes),offeringModel:z.enum(offeringModels).optional(),services:serviceLabels.optional(),bio:z.string().trim().max(1200),town:z.string().trim().max(100),
 whatsapp:phone,publicPhone:phone,publicEmail:email,website:web(),instagram:web('instagram.com'),facebook:web('facebook.com'),tiktok:web('tiktok.com'),
 logo:media,cover:media,fulfilment:z.enum(fulfilmentOptions),published:z.boolean(),allowNoContact:z.boolean(),featured:z.boolean()}).strict();
const create=z.object({action:z.literal('create'),name,handle,contactName:z.string().trim().max(200),phone,email,businessType:z.enum(businessTypes),offeringModel:z.enum(offeringModels).optional(),town:z.string().trim().max(100)}).strict();
const item=z.object({action:z.literal('item'),supplierId:id,id:id.optional(),version:version.optional(),name:z.string().trim().min(2).max(120),description:z.string().trim().min(2).max(2000),kind:z.enum(makerKinds),price:z.number().min(.01).max(9999999999.99).multipleOf(.01).nullable(),image:itemMedia,published:z.boolean(),madeToOrder:z.boolean()}).strict().refine(v=>!v.id||!!v.version,'An item version is required');
const input=z.union([profile,create,item]);
const detailSelect={id:true,name:true,contactName:true,email:true,phone:true,status:true,applicationStatus:true,reviewVersion:true,reviewNotes:true,applicantFeedback:true,updatedAt:true,businessType:true,offeringModel:true,businessOfferingLabels:true,makerHandle:true,makerBio:true,makerTown:true,makerWhatsApp:true,businessPublicPhone:true,businessPublicEmail:true,businessWebsite:true,businessInstagram:true,businessFacebook:true,businessTikTok:true,businessLogo:true,businessCover:true,makerFulfilment:true,makerPublished:true,makerAllowNoContact:true,makerHomepageFeatured:true} satisfies Prisma.SupplierSelect;
const query=z.object({id:id.optional(),q:z.string().trim().max(120).default(''),page:z.coerce.number().int().min(1).max(100000).default(1),itemPage:z.coerce.number().int().min(1).max(100000).default(1)});
class WorkspaceError extends Error{constructor(message:string,public status:number){super(message)}}
const fail=(message:string,status=400)=>{throw new WorkspaceError(message,status)};
export const GET=requireAdminSimple(async request=>{
 const parsed=query.safeParse(Object.fromEntries(new URL(request.url).searchParams));
 if(!parsed.success)return reply({error:'Invalid filters'},400);
 const {id,q,page,itemPage}=parsed.data;
 try{
  if(id){
   const [vendor,items,total]=await prisma.$transaction([
    prisma.supplier.findUnique({where:{id},select:detailSelect}),
    prisma.makerItem.findMany({where:{supplierId:id},select:{id:true,name:true,description:true,kind:true,price:true,image:true,published:true,moderationBlocked:true,madeToOrder:true,updatedAt:true},orderBy:[{name:'asc'},{id:'asc'}],skip:(itemPage-1)*25,take:25}),
    prisma.makerItem.count({where:{supplierId:id}})
   ]);
   if(!vendor)return reply({error:'Vendor not found'},404);
   return reply({vendor,items:items.map(i=>({...i,price:i.price?.toString()??null})),itemPages:Math.max(1,Math.ceil(total/25))});
  }
  const where:Prisma.SupplierWhereInput=q?{OR:[{name:{contains:q,mode:'insensitive'}},{makerHandle:{contains:q,mode:'insensitive'}}]}:{};
  const [vendors,total]=await prisma.$transaction([prisma.supplier.findMany({where,select:{id:true,name:true,businessType:true,applicationStatus:true,status:true,makerPublished:true,makerHandle:true,_count:{select:{makerItems:true}}},orderBy:[{createdAt:'desc'},{id:'asc'}],skip:(page-1)*20,take:20}),prisma.supplier.count({where})]);
  return reply({vendors,pages:Math.max(1,Math.ceil(total/20))});
 }catch(e){return adminDataError(e,'Unable to load vendors')}
});
export const POST=requireAdminSimple(async request=>{
 if(!validateOrigin(request))return reply({error:'Invalid request origin'},403);
 const parsed=input.safeParse(await request.json().catch(()=>null));
 if(!parsed.success)return reply({error:parsed.error.issues[0]?.message||'Invalid vendor data'},400);
 const v=parsed.data, actor=request.user!.userId;
 try{
  const result=await prisma.$transaction(async tx=>{
   if(v.action==='create'){
    if(await tx.supplier.findFirst({where:{OR:[{makerHandle:v.handle},{name:{equals:v.name,mode:'insensitive'}}]},select:{id:true}}))return fail('A business with this name or handle exists',409);
    const created=await tx.supplier.create({data:{name:v.name,contactName:v.contactName||v.name,phone:normalize(v.phone)||'',email:v.email||null,country:'Sri Lanka',makerTown:v.town||null,businessType:v.businessType,...(v.offeringModel?{offeringModel:v.offeringModel}:{}),makerHandle:v.handle,status:'inactive',applicationStatus:'pending',makerPublished:false},select:{id:true}});
    await tx.auditLog.create({data:{userId:actor,action:'admin-create-vendor',resourceType:'supplier',resourceId:created.id,after:{name:v.name,applicationStatus:'pending'}}});
    return {id:created.id};
   }
   const supplierId=v.action==='profile'?v.id:v.supplierId;
   const current=await tx.supplier.findUnique({where:{id:supplierId},select:detailSelect});
   if(!current)throw new WorkspaceError('Vendor not found',404);
   const approved=current.applicationStatus==='approved'&&current.status==='active';
   if(v.action==='profile'){
    if(current.updatedAt.getTime()!==new Date(v.version).getTime())return fail('Vendor changed. Refresh and retry.',409);
    if(current.makerHandle&&current.makerHandle!==v.handle)return fail('Existing profile URLs cannot be changed.',409);
    const contacts={makerWhatsApp:normalize(v.whatsapp),businessPublicPhone:normalize(v.publicPhone),businessPublicEmail:v.publicEmail||null,businessWebsite:v.website||null,businessInstagram:v.instagram||null,businessFacebook:v.facebook||null,businessTikTok:v.tiktok||null};
    const independent=['maker','mobile_food'].includes(v.businessType);
    if(v.allowNoContact&&!independent)return fail('Contact-free discovery is only available to independent food providers.');
    if(v.featured&&!independent)return fail('Homepage priority is only available to independent food providers.');
    if(v.published&&(!approved||!v.bio))return fail('Approve the vendor and enter a description before publishing.');
    if(v.published&&!v.allowNoContact&&!Object.values(resolveMakerContacts(contacts)).some(Boolean))return fail('Add a valid public contact or explicitly allow discovery without ordering.');
    const changed=await tx.supplier.updateMany({where:{id:v.id,updatedAt:current.updatedAt},data:{name:v.name,contactName:v.contactName,phone:normalize(v.phone)||'',email:v.email||null,businessType:v.businessType,...(v.offeringModel?{offeringModel:v.offeringModel}:{}),...(v.services!==undefined?{businessOfferingLabels:v.services}:{}),makerHandle:v.handle,makerBio:v.bio||null,makerTown:v.town||null,makerFulfilment:v.fulfilment,businessLogo:v.logo||null,businessCover:v.cover||null,...contacts,makerPublished:v.published,makerAllowNoContact:v.published&&v.allowNoContact,makerHomepageFeatured:v.featured}});
    if(!changed.count)return fail('Vendor changed. Refresh and retry.',409);
    const offeringModel=v.offeringModel??current.offeringModel;
    if(!sellsProducts({offeringModel})){
     await tx.wholesaleListing.updateMany({where:{published:true,item:{supplierId:v.id}},data:{published:false}});
     await tx.makerItem.updateMany({where:{supplierId:v.id,published:true},data:{published:false}});
    }
    await tx.auditLog.create({data:{userId:actor,action:'admin-edit-vendor',resourceType:'supplier',resourceId:v.id,before:{offeringModel:current.offeringModel,makerPublished:current.makerPublished,allowNoContact:current.makerAllowNoContact,featured:current.makerHomepageFeatured},after:{offeringModel,makerPublished:v.published,allowNoContact:v.published&&v.allowNoContact,featured:v.featured}}});
    return {id:v.id};
   }
   if(!sellsProducts(current))return fail(servicesOnlyMessage,403);
   if(v.published&&!approved)return fail('Approve this vendor before publishing menu items.');
   const fields={name:v.name,description:v.description,kind:v.kind,price:v.price,image:v.image||null,madeToOrder:v.madeToOrder,published:v.published};
   if(v.id){
    const previous=await tx.makerItem.findFirst({where:{id:v.id,supplierId},select:{id:true,published:true,moderationBlocked:true,updatedAt:true,firstPublishedAt:true}});
    if(!previous)throw new WorkspaceError('Item not found for this vendor',404);
    if(previous.updatedAt.getTime()!==new Date(v.version!).getTime())return fail('Item changed. Refresh and retry.',409);
    if(v.published&&previous.moderationBlocked)return fail('Restore the restricted item in Product listings first.',409);
    const changed=await tx.makerItem.updateMany({where:{id:v.id,supplierId,updatedAt:previous.updatedAt},data:{...fields,...(v.published&&!previous.firstPublishedAt?{firstPublishedAt:new Date()}: {})}});
    if(!changed.count)return fail('Item changed. Refresh and retry.',409);
    await tx.auditLog.create({data:{userId:actor,action:'admin-edit-vendor-item',resourceType:'maker_item',resourceId:v.id,before:{published:previous.published},after:{published:v.published,supplierId}}});
    return {id:v.id};
   }
   const slug=(v.name.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,55)||'item')+'-'+randomUUID().slice(0,12);
   const created=await tx.makerItem.create({data:{...fields,slug,supplierId,...(v.published?{firstPublishedAt:new Date()}: {})},select:{id:true}});
   await tx.auditLog.create({data:{userId:actor,action:'admin-create-vendor-item',resourceType:'maker_item',resourceId:created.id,after:{published:v.published,supplierId}}});
   return created;
  },{isolationLevel:Prisma.TransactionIsolationLevel.Serializable,timeout:15000});
  return reply({ok:true,...result});
 }catch(e){
  if(e instanceof WorkspaceError)return reply({error:e.message},e.status);
  if(e instanceof Prisma.PrismaClientKnownRequestError&&['P2002','P2034'].includes(e.code))return reply({error:'A conflicting update or duplicate value was detected. Refresh and retry.'},409);
  return adminDataError(e,'Unable to save vendor');
 }
});
