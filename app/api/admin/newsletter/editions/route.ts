import {NextResponse} from 'next/server';
import {z} from 'zod';
import prisma from '@/lib/prisma';
import {requireAdminSimple,validateOrigin,checkRateLimit} from '@/lib/middleware/adminAuth';
import {newsletterEditionSchema,renderNewsletter,newsletterText} from '@/lib/newsletterEditorial';
import {newsletterSenderConfigured,sendNewsletterEmail} from '@/lib/newsletterSender';
import {unsubscribeToken} from '@/lib/newsletterTokens';
import {absoluteUrl} from '@/lib/config/site';
import {publicMakerWhere,makerItemPath} from '@/lib/makers';
import {directoryProspectWhere} from '@/lib/discovery';
import {publishedContentWhere,contentPath} from '@/lib/discoveryContent';
import {fieldNotes,notePath} from '@/lib/fieldNotes';
import {readPublicFoodFeed} from '@/lib/publicFoodFeed';
import {publishedJournalWhere} from '@/lib/journalService';
const reply=(data:unknown,status=200)=>NextResponse.json(data,{status,headers:{'Cache-Control':'private, no-store'}});
const eligible={isActive:true,newsletterConfirmedAt:{not:null}} as const;
export const GET=requireAdminSimple(async()=>{
 const since=new Date(Date.now()-7*86400000);
 const [editions,subscribers,businesses,prospects,products,content,stories]=await Promise.all([
 prisma.newsletterEdition.findMany({orderBy:{createdAt:'desc'},take:30,include:{_count:{select:{deliveries:true}}}}),
 prisma.subscriber.count({where:eligible}),
 prisma.supplier.findMany({where:{...publicMakerWhere,updatedAt:{gte:since}},select:{name:true,makerBio:true,makerHandle:true},take:20,orderBy:{updatedAt:'desc'}}),
 prisma.discoveryProspect.findMany({where:{...directoryProspectWhere,reviewedAt:{gte:since}},select:{id:true,name:true,products:true},take:20,orderBy:{reviewedAt:'desc'}}),
 prisma.makerItem.findMany({where:{published:true,moderationBlocked:false,updatedAt:{gte:since},supplier:publicMakerWhere},select:{name:true,description:true,slug:true,supplier:{select:{makerHandle:true}}},take:20,orderBy:{updatedAt:'desc'}}),
 prisma.discoveryContent.findMany({where:{...publishedContentWhere,updatedAt:{gte:since},OR:[{kind:{not:'event'}},{kind:'event',endsAt:{gte:new Date()}}]},select:{title:true,summary:true,kind:true,slug:true},take:20,orderBy:{updatedAt:'desc'}}),
 prisma.blog.findMany({where:{published:true,isDeleted:false,publishedAt:{gte:since},OR:[publishedJournalWhere,{supplier:publicMakerWhere}]},select:{title:true,excerpt:true,slug:true,supplier:{select:{makerHandle:true}}},take:20,orderBy:{publishedAt:'desc'}})
 ]);
 const block=(heading:string,body:string|null,href:string,label:string)=>({heading:heading.slice(0,160),body:(body||'').slice(0,2000),href,label});
 const feed=await readPublicFoodFeed();
 const feedBlocks=feed.entries.slice(0,15).map(e=>block(e.title,e.kind==='Drop'?'Time-sensitive batch: '+e.body+' Confirm with the maker; this may change before delivery.':e.body,e.href,'View discovery'));
 const candidates=[...businesses.map(b=>block(b.name,b.makerBio,'/makers/'+b.makerHandle,'Meet the business')),...prospects.map(b=>block(b.name,b.products,'/places/'+b.id,'Discover business')),...products.map(p=>block(p.name,p.description,makerItemPath(p.supplier.makerHandle,p.slug),'Discover offering')),...content.map(c=>block(c.title,c.summary,contentPath(c.kind,c.slug),'Read more')),...stories.map(s=>block(s.title,s.excerpt,s.supplier?.makerHandle?'/makers/'+s.supplier.makerHandle+'/stories/'+s.slug:'/blog/'+s.slug,'Read the story'))];
 const uniqueCandidates=[block('FreshPick Feed','See current food discoveries, new products and upcoming drops.','/food-feed','Explore the feed'),block('FreshPick Live','Check current reported stops when you open the live directory.','/live','View live vendors'),...feedBlocks,...fieldNotes.slice(0,8).map(n=>block(n.title,n.excerpt,notePath(n),'Read the journal')),...candidates].filter((v,i,all)=>all.findIndex(x=>x.href===v.href)===i);
 const counts=await prisma.newsletterDelivery.groupBy({by:['editionId','status'],where:{editionId:{in:editions.map(e=>e.id)}},_count:{_all:true}});
 return reply({editions,candidates:uniqueCandidates,subscribers,counts,senderConfigured:newsletterSenderConfigured()});
});
const save=z.object({action:z.literal('save'),id:z.string().uuid().optional(),version:z.string().datetime().optional(),edition:newsletterEditionSchema}).strict();
const operate=z.object({action:z.enum(['queue','send']),id:z.string().uuid(),version:z.string().datetime(),confirmed:z.literal(true)}).strict();
export const POST=requireAdminSimple(async request=>{
 if(!validateOrigin(request))return reply({error:'Invalid request origin'},403);
 const raw=await request.json().catch(()=>null),draft=save.safeParse(raw);
 if(draft.success){const {id,version,edition}=draft.data;if(id){if(!version)return reply({error:'Version required'},400);const updated=await prisma.newsletterEdition.updateMany({where:{id,status:'draft',updatedAt:new Date(version)},data:edition});if(!updated.count)return reply({error:'Edition changed or is locked. Reload.'},409);return reply({edition:await prisma.newsletterEdition.findUniqueOrThrow({where:{id}})});}return reply({edition:await prisma.newsletterEdition.create({data:{...edition,createdBy:request.user!.userId}})});}
 const test=z.object({action:z.literal('test'),id:z.string().uuid(),version:z.string().datetime()}).strict().safeParse(raw);
 if(test.success){
  if(!newsletterSenderConfigured())return reply({error:'Configure newsletter sender first.'},503);
  const admin=request.user!;
  if(!z.string().email().safeParse(admin.email).success)return reply({error:'Your admin account needs a valid email.'},400);
  if(!checkRateLimit('newsletter-test:'+admin.userId,3,3600000))return reply({error:'Test email limit reached.'},429);
  const row=await prisma.newsletterEdition.findFirst({where:{id:test.data.id,status:'draft',updatedAt:new Date(test.data.version)}});
  if(!row)return reply({error:'Save or reload the draft first.'},409);
  const edition=newsletterEditionSchema.parse({subject:row.subject,title:row.title,preheader:row.preheader,intro:row.intro,blocks:row.blocks});
  try{await sendNewsletterEmail({to:admin.email,subject:'[TEST] '+edition.subject,html:renderNewsletter(edition),text:edition.title+'\n'+edition.intro+'\nTest edition only.',key:'newsletter-test:'+row.id+':'+row.updatedAt.getTime()+':'+admin.userId});return reply({ok:true});}catch{return reply({error:'Test delivery not confirmed. Check provider activity.'},503);}
 }
 const parsed=operate.safeParse(raw);if(!parsed.success)return reply({error:'Invalid edition action'},400);
 const {id,version,action}=parsed.data;
 if(!newsletterSenderConfigured())return reply({error:'Configure the separate newsletter sender first.'},503);
 if(action==='queue'){
  try{const result=await prisma.$transaction(async tx=>{
   const row=await tx.newsletterEdition.findFirst({where:{id,status:'draft',updatedAt:new Date(version)}});
   if(!row)return null;
   const recipients=await tx.subscriber.findMany({where:eligible,select:{id:true,unsubscribeVersion:true},take:1001});
   if(!recipients.length||recipients.length>1000)throw Error('Audience must contain 1–1000 confirmed subscribers for this pilot.');
   const changed=await tx.newsletterEdition.updateMany({where:{id,status:'draft',updatedAt:new Date(version)},data:{status:'queued',queuedAt:new Date()}});if(!changed.count)return null;
   await tx.newsletterDelivery.createMany({data:recipients.map(s=>({editionId:id,subscriberId:s.id,subscriptionVersion:s.unsubscribeVersion}))});
   await tx.auditLog.create({data:{userId:request.user!.userId,action:'newsletter.queue',resourceType:'newsletter',resourceId:id,after:{recipients:recipients.length}}});
   return recipients.length;
  },{isolationLevel:'Serializable'});return result===null?reply({error:'Edition changed or is already queued.'},409):reply({ok:true,queued:result});}catch{return reply({error:'Unable to queue. Confirm 1–1000 eligible subscribers and reload.'},409);}
 }
 const edition=await prisma.newsletterEdition.findFirst({where:{id,status:'queued',updatedAt:new Date(version)}});if(!edition)return reply({error:'Reload queued edition.'},409);
 const validated=newsletterEditionSchema.parse({subject:edition.subject,title:edition.title,preheader:edition.preheader,intro:edition.intro,blocks:edition.blocks});
 // Never automatically resend uncertain attempts. A provider timeout can mean acceptance.
 await prisma.newsletterDelivery.updateMany({where:{editionId:id,status:'sending',attemptedAt:{lt:new Date(Date.now()-600000)}},data:{status:'needs_review'}});
 const rows=await prisma.newsletterDelivery.findMany({where:{editionId:id,status:'pending'},take:2,orderBy:{id:'asc'}});
 let sent=0,skipped=0,needsReview=0;
 for(const row of rows){
  const claimed=await prisma.newsletterDelivery.updateMany({where:{id:row.id,status:'pending'},data:{status:'sending',attemptedAt:new Date()}});if(!claimed.count)continue;
  try{
   const subscriber=await prisma.subscriber.findFirst({where:{id:row.subscriberId,...eligible,unsubscribeVersion:row.subscriptionVersion}});
   if(!subscriber){await prisma.newsletterDelivery.update({where:{id:row.id},data:{status:'skipped'}});skipped++;continue;}
   const token=encodeURIComponent(unsubscribeToken(subscriber.id,subscriber.unsubscribeVersion)),unsubscribe=absoluteUrl('/newsletter/unsubscribe?token='+token);
   const providerId=await sendNewsletterEmail({to:subscriber.email,subject:validated.subject,html:renderNewsletter(validated,unsubscribe),text:newsletterText(validated,unsubscribe),key:'newsletter-delivery:'+row.id,headers:{'List-Unsubscribe':'<'+absoluteUrl('/api/newsletter/one-click?token='+token)+'>','List-Unsubscribe-Post':'List-Unsubscribe=One-Click'}});
   await prisma.newsletterDelivery.update({where:{id:row.id},data:{status:'sent',providerId,sentAt:new Date()}});sent++;
  }catch{await prisma.newsletterDelivery.updateMany({where:{id:row.id,status:'sending'},data:{status:'needs_review'}});needsReview++;break;}
 }
 const remaining=await prisma.newsletterDelivery.count({where:{editionId:id,status:{in:['pending','sending','needs_review']}}});
 if(!remaining)await prisma.newsletterEdition.updateMany({where:{id,status:'queued'},data:{status:'completed'}});
 return reply({ok:true,sent,skipped,needsReview,remaining});
});
