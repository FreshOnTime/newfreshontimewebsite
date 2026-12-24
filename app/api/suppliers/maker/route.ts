import { availabilityChange } from '@/lib/listingAvailability';
import {menuAiConfig} from '@/lib/menuAiIntake';
import {publicMapLocationSchema} from '@/lib/publicMapLocation';
import { randomUUID } from 'node:crypto';
import { Prisma } from '@prisma/client';
import { parsePhoneNumberFromString } from 'libphonenumber-js';
import { z } from 'zod';
import {dietaryTagSchema,productDraftBatch} from '@/lib/productIntake';
import { validateOrigin,checkRateLimit } from '@/lib/middleware/adminAuth';
import { requireAuth } from '@/lib/auth';
import { fulfilmentOptions, makerImageSrc, makerKinds, makerSummarySelect } from '@/lib/makers';
import prisma from '@/lib/prisma';
import {businessSpecialties,businessArticleTopics} from '@/lib/businessSpecialties';
import {businessMediaSource} from '@/lib/businessMedia';
import {businessTypes,officialHttps} from '@/lib/businessTypes';
import {offeringModels,sellsProducts,serviceLabels,servicesOnlyMessage} from '@/lib/offeringModel';

import { publicEmail, resolveMakerContacts } from '@/lib/makerContacts';

const optionalEmail = z.string().trim().max(254).refine(v => !v || !!publicEmail(v), 'Enter a valid public email address').optional();
const optionalPhone = z.string().trim().max(32).refine(v => !v || !!parsePhoneNumberFromString(v,'LK')?.isValid(), 'Enter a valid public phone number').optional();
const optionalWebsite = (host?: string) => z.string().trim().max(2048).refine(v => !v || !!officialHttps(v,host), 'Enter a valid HTTPS link'+(host ? ' for '+host : '')).optional();
const normalizePhone = (v: string) => v ? parsePhoneNumberFromString(v,'LK')!.number : null;

const price = z.number().min(0.01).max(9999999999.99).multipleOf(0.01);
const dateTime = z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/, 'Choose a Sri Lanka date and time')
  .refine(value => {
    const localClock = new Date(`${value}:00Z`);
    return !Number.isNaN(localClock.getTime()) && localClock.toISOString().slice(0, 16) === value;
  }, 'Choose a valid Sri Lanka date and time')
  .transform(value => new Date(`${value}:00+05:30`));
const id = z.string().min(1).max(100);
const mediaUrl=z.string().max(2048).refine(v=>!!businessMediaSource(v),'Choose a valid image');
const articleCover=z.object({url:mediaUrl,alt:z.string().trim().min(1).max(200)});
const actions = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('profile'),
    publicMapLocation:publicMapLocationSchema.optional(),
    businessType:z.enum(businessTypes).optional(),
    offeringModel:z.enum(offeringModels).optional(),
    services:serviceLabels.optional(),
    businessSpecialties:z.array(z.enum(businessSpecialties)).max(8).transform(values=>[...new Set(values)]).optional(),
    website:z.string().trim().max(2048).optional().refine(v=>!v||!!officialHttps(v),'Enter a valid HTTPS website'),
    instagram:z.string().trim().max(2048).optional().refine(v=>!v||!!officialHttps(v,'instagram.com'),'Enter a valid Instagram profile URL'),
    publicEmail: optionalEmail,
    publicPhone: optionalPhone,
    facebook: optionalWebsite('facebook.com'),
    tiktok: optionalWebsite('tiktok.com'),
    logo:mediaUrl.nullable().optional(),
    cover:mediaUrl.nullable().optional(),
    handle: z.string().trim().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).min(3).max(50),
    bio: z.string().trim().max(1200),
    town: z.string().trim().min(2).max(100),
    phone: z.string().trim().max(32).refine(v=>!v||!!parsePhoneNumberFromString(v,'LK')?.isValid(),'Enter a valid WhatsApp number'),
    fulfilment: z.enum(fulfilmentOptions),
    published: z.boolean(),
  }),
  z.object({
    action: z.literal('item'),
    requestId: z.string().uuid().optional(),
    id: id.optional(),
    updatedAt: z.string().datetime().transform(value => new Date(value)).optional(),
    name: z.string().trim().min(2).max(120),
    description: z.string().trim().min(2).max(2000),
    kind: z.enum(makerKinds),
    dietaryTags:dietaryTagSchema.optional(),
    price: price.nullable(),
    netGrams: z.number().int().min(1).max(1000000).nullable().optional(),
    image: z.string().max(2048).nullable().refine(value => value === null || !!makerImageSrc(value), 'Choose a valid item image'),
    contactWhatsApp: optionalPhone,
    contactEmail: optionalEmail,
    contactPhone: optionalPhone,
    contactWebsite: optionalWebsite(),
    purchaseUrl: optionalWebsite(),
    availability: z.enum(['confirm','clear']).optional(),
    madeToOrder: z.boolean(),
    published: z.boolean(),
  }),
  z.object({
    action: z.literal('batch'),
    itemId: id,
    note: z.string().trim().max(500),
    price,
    cutoff: dateTime,
    readyAt: dateTime,
  }),
  z.object({ action: z.literal('batch-status'), id, soldOut: z.boolean() }),
  z.object({
    action: z.literal('story'),
    requestId: z.string().uuid().optional(),
    updatedAt: z.string().datetime().transform(value=>new Date(value)).optional(),
    category:z.enum(businessArticleTopics).nullable().optional(),
    featuredImage:articleCover.nullable().optional(),
    id: id.optional(),
    title: z.string().trim().min(3).max(150),
    excerpt: z.string().trim().min(3).max(300),
    content: z.string().trim().min(3).max(18000),
    itemIds: z.array(id).max(10).transform(values => [...new Set(values)]),
    published: z.boolean(),
  }),
]);

function slugFor(title: string) {
  const prefix = title.normalize('NFKD').toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 55).replace(/^-|-$/g, '');
  return `${prefix || 'freshpick'}-${randomUUID().slice(0, 12)}`;
}

async function approvedSupplier(userId: string, role: string) {
  if (role !== 'supplier') return null;
  const account = await prisma.user.findUnique({
    where: { id: userId },
    select: { supplier: { select: { ...makerSummarySelect, publicMapLatitude:true,publicMapLongitude:true, status: true, applicationStatus: true, makerPublished: true } } },
  });
  const supplier = account?.supplier;
  return supplier?.status === 'active' && supplier.applicationStatus === 'approved' ? supplier : null;
}

const fail = (error: string, status: number) => Response.json({ error }, { status });
const approvalRequired = () => fail('Your business page needs approval before you can publish. Check your notifications for updates.', 403);
const missing = () => fail('This entry was not found in your business studio.', 404);

export const GET = requireAuth(async request => {
  const supplier = await approvedSupplier(request.user!.userId, request.user!.role);
  if (!supplier) return approvalRequired();
  const [items, stories] = await Promise.all([
    prisma.makerItem.findMany({
      where: { supplierId: supplier.id },
      orderBy: { createdAt: 'desc' },
      include: { batches: { where: { cutoff: { gt: new Date() } }, orderBy: { readyAt: 'asc' } } },
    }),
    prisma.blog.findMany({
      where: { supplierId: supplier.id, isDeleted: false },
      orderBy: { updatedAt: 'desc' },
      select: { id: true, slug: true, title: true, excerpt: true, content: true, category:true, featuredImage:true, updatedAt:true, published: true, makerItems: { select: { itemId: true } } },
    }),
  ]);
  return Response.json({ supplier, items, stories, profileAiEnabled: !!menuAiConfig(process.env) }, { headers: { 'Cache-Control': 'private, no-store' } });
});

export const POST = requireAuth(async request => {
  if(!validateOrigin(request))return fail('Invalid request origin.',403);
  const user = request.user!;
  const supplier = await approvedSupplier(user.userId, user.role);
  if (!supplier) return approvalRequired();
  const body=await request.json().catch(()=>null);
  if(body?.action==='importDrafts'){
    if(!sellsProducts(supplier))return fail(servicesOnlyMessage,403);
    if(!supplier.makerHandle)return fail('Save your business profile first.',409);
    if(!checkRateLimit('maker-import:'+user.userId,5,60000))return fail('Too many imports.',429);
    const batch=productDraftBatch.safeParse({rows:body.rows});if(!batch.success)return fail('Import requires 1–30 valid products.',400);
    try{
     const result=await prisma.$transaction(async tx=>{
      const current=await tx.user.findFirst({where:{id:user.userId,supplierId:supplier.id,supplier:{status:'active',applicationStatus:'approved'}},select:{id:true}});
      if(!current)return null;
      const seen=new Set<string>();let created=0,skipped=0;
      for(const row of batch.data.rows){
       const key=row.name.normalize('NFKC').trim().toLowerCase();
       if(seen.has(key)||await tx.makerItem.findFirst({where:{supplierId:supplier.id,name:{equals:row.name,mode:'insensitive'}},select:{id:true}})){skipped++;continue;}seen.add(key);
       await tx.makerItem.create({data:{...row,supplierId:supplier.id,slug:slugFor(row.name),published:false}});created++;
      }
      return {created,skipped};
     },{isolationLevel:Prisma.TransactionIsolationLevel.Serializable,timeout:15000});
     return result?Response.json({ok:true,...result}):approvalRequired();
    }catch{return fail('Draft import failed. No partial changes committed.',503);}
  }
  const parsed = actions.safeParse(body);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? 'Check the submitted fields.', 400);
  const data = parsed.data;
  const supplierId = supplier.id;

  try {
    if (data.action === 'profile') {
      const phone = data.phone ? parsePhoneNumberFromString(data.phone,'LK') : undefined;
      const contacts=resolveMakerContacts({
        makerWhatsApp:phone?.number??null,
        businessPublicEmail:data.publicEmail!==undefined?data.publicEmail:supplier.businessPublicEmail,
        businessPublicPhone:data.publicPhone!==undefined?normalizePhone(data.publicPhone):supplier.businessPublicPhone,
        businessWebsite:data.website!==undefined?data.website:supplier.businessWebsite,
        businessInstagram:data.instagram!==undefined?data.instagram:supplier.businessInstagram,
        businessFacebook:data.facebook!==undefined?data.facebook:supplier.businessFacebook,
        businessTikTok:data.tiktok!==undefined?data.tiktok:supplier.businessTikTok,
      });
      if(data.published&&!Object.values(contacts).some(Boolean))return fail('Add at least one valid public contact method before publishing.',400);
      const servicesOnly = !sellsProducts({ offeringModel: data.offeringModel ?? supplier.offeringModel });
      const change = {
        where: { id: supplierId, status:'active',applicationStatus:'approved', OR: [{ makerHandle: null }, { makerHandle: data.handle }] },
        data: {
          ...(data.businessType?{businessType:data.businessType}:{}),
          ...(data.offeringModel?{offeringModel:data.offeringModel}:{}),
          ...(data.services!==undefined?{businessOfferingLabels:data.services}:{}),
          ...(data.businessSpecialties!==undefined?{businessSpecialties:data.businessSpecialties}:{}),
          ...(data.website!==undefined?{businessWebsite:officialHttps(data.website)||null}:{}),
          ...(data.instagram!==undefined?{businessInstagram:officialHttps(data.instagram,"instagram.com")||null}:{}),
          ...(data.publicEmail!==undefined?{businessPublicEmail:data.publicEmail||null}:{}),
          ...(data.publicPhone!==undefined?{businessPublicPhone:normalizePhone(data.publicPhone)}:{}),
          ...(data.facebook!==undefined?{businessFacebook:officialHttps(data.facebook,'facebook.com')||null}:{}),
          ...(data.tiktok!==undefined?{businessTikTok:officialHttps(data.tiktok,'tiktok.com')||null}:{}),
          ...(data.logo!==undefined?{businessLogo:data.logo}:{}),
          ...(data.cover!==undefined?{businessCover:data.cover}:{}),
          ...(data.publicMapLocation!==undefined?{publicMapLatitude:data.publicMapLocation?.latitude??null,publicMapLongitude:data.publicMapLocation?.longitude??null}:{}),
          makerHandle: data.handle, makerBio: data.bio, makerTown: data.town,
          makerWhatsApp: phone?.number??null, makerFulfilment: data.fulfilment, makerPublished: data.published, makerAllowNoContact: false,
        },
      } satisfies Prisma.SupplierUpdateManyArgs;
      // Becoming service-only hides products in the same transaction. They stay in the studio as drafts.
      const updated = servicesOnly ? await prisma.$transaction(async tx => {
        const result = await tx.supplier.updateMany(change);
        if (result.count) {
          await tx.wholesaleListing.updateMany({ where: { published: true, item: { supplierId } }, data: { published: false } });
          await tx.makerItem.updateMany({ where: { supplierId, published: true }, data: { published: false } });
        }
        return result;
      }) : await prisma.supplier.updateMany(change);
      if (!updated.count) return fail('Your business approval or public handle changed. Refresh your studio before saving.', 409);
      return Response.json({ ok: true });
    }

    if (!supplier.makerHandle) return fail('Save your business profile first.', 409);

    if (!sellsProducts(supplier) && (data.action === 'item' || data.action === 'batch' || data.action === 'batch-status')) return fail(servicesOnlyMessage, 403);

    switch (data.action) {
      case 'item': {
        const { id: itemId, updatedAt, name, description, kind, price, image, madeToOrder, published } = data;
        const fields = { name, description, kind, price, image, madeToOrder, published,
          ...availabilityChange(data.availability),
          ...(data.netGrams !== undefined ? {netGrams:data.netGrams} : {}),
          ...(data.dietaryTags!==undefined?{dietaryTags:data.dietaryTags}:{}),
          ...(data.contactWhatsApp!==undefined?{contactWhatsApp:normalizePhone(data.contactWhatsApp)}:{}),
          ...(data.contactEmail!==undefined?{contactEmail:data.contactEmail||null}:{}),
          ...(data.contactPhone!==undefined?{contactPhone:normalizePhone(data.contactPhone)}:{}),
          ...(data.contactWebsite!==undefined?{contactWebsite:officialHttps(data.contactWebsite)||null}:{}),
          ...(data.purchaseUrl!==undefined?{purchaseUrl:officialHttps(data.purchaseUrl)||null}:{}),
        };
        if (!itemId) {
          if(data.requestId){const slug='listing-'+data.requestId;await prisma.makerItem.upsert({where:{supplierId_slug:{supplierId,slug}},create:{...fields,supplierId,slug},update:{}});}else await prisma.makerItem.create({ data: { ...fields, supplierId, slug: slugFor(fields.name) } });
          break;
        }
        if(published&&await prisma.makerItem.findFirst({where:{id:itemId,supplierId,moderationBlocked:true},select:{id:true}}))return fail('FreshPick has restricted this listing. Contact support before publishing.',403);
        const item = await prisma.makerItem.updateMany({
          where: { id: itemId, supplierId, ...(published?{moderationBlocked:false}:{}), ...(updatedAt && { updatedAt }) },
          data: fields,
        });
        if (!item.count) return updatedAt
          ? fail('This listing changed. Reload your listings before editing it again.', 409)
          : missing();
        break;
      }
      case 'batch': {
        if (data.cutoff <= new Date() || data.readyAt < data.cutoff) {
          return fail('Use a future preorder cutoff on or before the ready time.', 400);
        }
        const item = await prisma.makerItem.findFirst({
          where: { id: data.itemId, supplierId, published: true }, select: { id: true },
        });
        if (!item) return missing();
        await prisma.makerBatch.create({
          data: { itemId: item.id, note: data.note, price: data.price, cutoff: data.cutoff, readyAt: data.readyAt },
        });
        break;
      }
      case 'batch-status': {
        const batch = await prisma.makerBatch.updateMany({
          where: { id: data.id, item: { supplierId }, cutoff: { gt: new Date() } },
          data: { soldOut: data.soldOut },
        });
        if (!batch.count) return missing();
        break;
      }
      case 'story': {
        const result = await prisma.$transaction(async tx => {
          const items = await tx.makerItem.count({ where: { id: { in: data.itemIds }, supplierId } });
          if (items !== data.itemIds.length) return 'invalid-tags';

          const fields = {
            title: data.title, excerpt: data.excerpt, content: data.content,
            ...(data.category!==undefined?{category:data.category}:{}),
            ...(data.featuredImage!==undefined?{featuredImage:data.featuredImage===null?Prisma.DbNull:data.featuredImage}:{}),
            authorName: supplier.name, published: data.published,
          };
          const tags = data.itemIds.map(itemId => ({ itemId }));
          if (!data.id) {
            const slug=data.requestId?'article-'+data.requestId:slugFor(data.title);
            if(data.requestId&&await tx.blog.findFirst({where:{slug,supplierId},select:{id:true}}))return 'saved';
            await tx.blog.create({
              data: {
                ...fields, supplierId, authorId: user.userId, slug,
                publishedAt: data.published ? new Date() : null, makerItems: { create: tags },
              },
            });
            return 'saved';
          }

          const story = await tx.blog.findFirst({
            where: { id: data.id, supplierId, isDeleted: false },
            select: { id: true, published: true, publishedAt: true, updatedAt:true },
          });
          if (!story) return 'missing';
          if(data.updatedAt&&data.updatedAt.getTime()!==story.updatedAt.getTime())return 'conflict';
          const changed=await tx.blog.updateMany({
            where: { id: story.id, supplierId, isDeleted: false, updatedAt:story.updatedAt },
            data: {
              ...fields, publishedAt: data.published ? (story.published ? story.publishedAt : new Date()) : null,
            },
          });
          if(!changed.count)return 'conflict';
          await tx.makerStoryItem.deleteMany({ where: { storyId: story.id } });
          await tx.makerStoryItem.createMany({ data: tags.map(tag => ({ ...tag, storyId: story.id })) });
          return 'saved';
        });
        if(result==='conflict')return fail('This article changed. Reload before editing again.',409);
        if (result === 'invalid-tags') return fail('Only tag items from your business studio.', 400);
        if (result === 'missing') return missing();
        break;
      }
    }
    return Response.json({ ok: true });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      return fail(data.action === 'profile' ? 'That handle is already taken.' : 'This entry conflicts with another update. Please retry.', 409);
    }
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') return missing();
    console.error('Maker publishing failed', error);
    return fail('Unable to save your changes. Please retry.', 500);
  }
});
