import {deliverAfterCommit, queueBusinessMail} from '@/lib/services/businessDelivery';
import { randomUUID } from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import prisma from '@/lib/prisma';
import { verifyToken } from '@/lib/auth';
import { businessPhoneSchema, normalizeSriLankanPhone } from '@/lib/utils/validation';
import { businessSpecialties } from '@/lib/businessSpecialties';
import { businessTypes } from '@/lib/businessTypes';
import { offeringsSchema,canonicalSpecialties,isBusinessApplicant } from '@/lib/businessOnboarding';
import { offeringModels } from '@/lib/offeringModel';
import { withRateLimit } from '@/lib/utils/rateLimit';

const supplierSchema = z.object({
  businessType: z.enum(businessTypes).optional(),
  businessSpecialties: z.array(z.enum(businessSpecialties)).max(8).transform(values=>[...new Set(values)]).optional(),
  offeringModel: z.enum(offeringModels).optional(),
  offerings: offeringsSchema.optional(),
  companyName: z.string().trim().min(1).max(150),
  contactName: z.string().trim().min(1).max(100).optional(),
  email: z.string().trim().toLowerCase().email().optional().or(z.literal('')),
  phone: businessPhoneSchema,
  reviewVersion: z.number().int().nonnegative().optional(),
  town: z.string().trim().min(2).max(100).optional(),
  country: z.literal('Sri Lanka').optional(),
  address: z.object({
    addressLine1: z.string().trim().min(1), city: z.string().trim().min(1),
    province: z.string().trim().min(1), postalCode: z.string().trim().min(1),
    country: z.string().trim().min(1),
  }).optional(),
  productListCsv: z.string().max(10000).optional(),
  productList: z.string().max(10000).optional(),
}).refine(data => !!(data.address || data.town), 'Enter your town');

class RegistrationError extends Error {
  constructor(message: string, public status: number) { super(message); }
}

async function notifyAdmins(supplierId: string, supplierName: string, updated: boolean) {
  try {
    const admins = await prisma.user.findMany({
      where: {
        isBanned: false,
        OR: [{ role: 'admin' }, { secondaryRoles: { has: 'admin' } }],
      },
      select: { id: true },
    });
    if (!admins.length) return;
    await prisma.notification.createMany({
      data: admins.map(admin => ({
        id: randomUUID(),
        title: updated ? 'Supplier application updated' : 'New supplier application',
        message: `${supplierName} submitted a food business profile for review.`,
        type: 'info' as const,
        targetUserId: admin.id,
        link: '/admin/supplier-applications',
      })),
    });
  } catch (error) {
    console.error('Supplier application admin notification failed', error);
  }
}

async function handleRegister(request: NextRequest) {
  try {
    const auth = await verifyToken(request);
    if (!auth) return NextResponse.json({ error: 'Sign in before applying as a supplier' }, { status: 401 });
    const parsed = supplierSchema.safeParse(await request.json());
    if (!parsed.success) return NextResponse.json({ error: 'Check your business and contact details', details: parsed.error.flatten().fieldErrors }, { status: 400 });
    const body = parsed.data;
    const mapped=body.offerings===undefined?body.businessSpecialties:canonicalSpecialties(body.offerings);
    const labels=body.offerings?.map(o=>o.label);
    const productNotes = (body.productListCsv || body.productList || '').trim() || undefined;

    const result = await prisma.$transaction(async tx => {
      const user = await tx.user.findUnique({ where: { id: auth.userId }, select: { id: true, role: true, secondaryRoles:true, supplierId: true, isBanned: true, firstName:true, lastName:true, email:true,isEmailVerified:true } });
      if (!user || user.isBanned) throw new RegistrationError('Sign in before applying as a supplier', 401);

      if (!isBusinessApplicant(user.role,user.secondaryRoles)) throw new RegistrationError('Use a regular member account to register a business',403);
      const contactName = [user.firstName,user.lastName].filter(Boolean).join(' ') || body.contactName || 'Business owner';
      const email = user.email?.trim().toLowerCase() || body.email || null;
      // Include legacy local and international spellings, not just canonical rows.
      const phoneCandidates = await tx.supplier.findMany({select:{id:true,phone:true}});
      const duplicatePhone = phoneCandidates.find(row => row.id !== user.supplierId && normalizeSriLankanPhone(row.phone) === body.phone);
      if (duplicatePhone) throw new RegistrationError('This phone number is already linked to a business. Contact FreshPick for help.',409);
      // An already-linked pending supplier can return to the application and
      // complete/correct the proposed catalogue instead of silently discarding it.
      if (user.supplierId) {
        const supplier = await tx.supplier.findUnique({ where: { id: user.supplierId } });
        if (!supplier) throw new RegistrationError('Your supplier link needs support. Contact FreshPick.', 409);
        const resubmitting = supplier.applicationStatus === 'rejected';
        if (resubmitting || supplier.applicationStatus === 'pending') {
          if (resubmitting && body.reviewVersion === undefined) {
            throw new RegistrationError('Reload the application before resubmitting.', 409);
          }
          if (body.reviewVersion !== undefined && body.reviewVersion !== supplier.reviewVersion) throw new RegistrationError('Your application changed. Refresh before editing again.',409);
          const duplicate=await tx.supplier.findFirst({where:{id:{not:supplier.id},OR:[{phone:body.phone},...(email?[{email:{equals:email,mode:'insensitive' as const}}]:[])]},select:{id:true}});
          if(duplicate)throw new RegistrationError('These contact details are already registered. Contact FreshPick for help.',409);
          const updated = await tx.supplier.update({
            where: { id: supplier.id, applicationStatus:supplier.applicationStatus,reviewVersion:supplier.reviewVersion },
            data: {
              reviewVersion:{increment:1},
              ...(resubmitting ? {
                applicationStatus: 'pending', status: 'inactive', makerPublished: false,
                reviewedAt: null, applicantFeedback: null,
              } : {}),
              name: body.companyName,
              ...(body.businessType ? {businessType:body.businessType}:{}),
              ...(body.offeringModel ? {offeringModel:body.offeringModel}:{}),
              ...(mapped !== undefined ? {businessSpecialties:mapped}:{}), ...(labels!==undefined?{businessOfferingLabels:labels}:{}),
              contactName,
              email,
              phone: body.phone,
              street: body.address?.addressLine1,
              city: body.town || body.address?.city, makerTown: body.town,
              state: body.address?.province,
              zipCode: body.address?.postalCode,
              country: body.country || body.address?.country,
              ...(productNotes !== undefined ? { notes: productNotes } : {}),
            },
          });
          const mailId = resubmitting && user.email && user.isEmailVerified
            ? await queueBusinessMail(tx, user.email, 'business-review:' + updated.id + ':' + updated.reviewVersion + ':' + user.id, 'submitted', updated)
            : undefined;
          return { supplier: updated, created: false, updated: true, mailId };
        }
        throw new RegistrationError('This application has already been reviewed. View its current status in your dashboard.',409);
      }

      const existing = await tx.supplier.findFirst({ where: { OR: [{ phone: body.phone }, ...(email ? [{ email: { equals:email,mode:'insensitive' as const } }] : [])] } });
      if (existing) throw new RegistrationError('A supplier with these contact details already exists. Contact FreshPick to link your account.', 409);
      const supplier = await tx.supplier.create({ data: {
        name: body.companyName, ...(body.businessType?{businessType:body.businessType}:{}), ...(body.offeringModel?{offeringModel:body.offeringModel}:{}), ...(mapped!==undefined?{businessSpecialties:mapped}:{}), ...(labels!==undefined?{businessOfferingLabels:labels}:{}), contactName, email,
        phone: body.phone, street: body.address?.addressLine1, city: body.town || body.address?.city, makerTown: body.town,
        state: body.address?.province, zipCode: body.address?.postalCode, country: body.country || body.address?.country,
        status: 'inactive', applicationStatus: 'pending', paymentTerms: 'net_30', notes: productNotes,
      } });
      const link = await tx.user.updateMany({ where: { id: user.id, supplierId: null }, data: { supplierId: supplier.id, ...(user.role === 'customer' ? { role: 'supplier' as const } : {}) } });
      if (link.count !== 1) throw new RegistrationError('Your supplier account changed. Retry to load its current link.', 409);
      const mailId = user.email && user.isEmailVerified
        ? await queueBusinessMail(tx, user.email, 'business-submitted:' + supplier.id + ':' + user.id, 'submitted', supplier)
        : undefined;
      return { supplier, created: true, updated: false, mailId };
    }, { isolationLevel: 'Serializable' });

    deliverAfterCommit([result.mailId]);
    if (result.created || result.updated) {
      await notifyAdmins(result.supplier.id, result.supplier.name, result.updated);
    }

    const message = result.created
      ? 'Supplier application saved'
      : result.updated
        ? 'Supplier application updated'
        : 'Supplier account already linked';
    return NextResponse.json({ message, supplier: { id: result.supplier.id, _id: result.supplier.id, name: result.supplier.name, applicationStatus: result.supplier.applicationStatus, reviewVersion: result.supplier.reviewVersion } }, { status: result.created ? 201 : 200 });
  } catch (error) {
    if (error instanceof RegistrationError) return NextResponse.json({ error: error.message }, { status: error.status });
    if (error instanceof SyntaxError) return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
    if(error&&typeof error==='object'&&'code' in error&&error.code==='P2025')return NextResponse.json({error:'Your application changed during review. Refresh to see its current status.'},{status:409});
    if (error && typeof error === 'object' && 'code' in error && error.code === 'P2034') return NextResponse.json({error:'Another application changed at the same time. Please retry.'},{status:409});
    if (error && typeof error === 'object' && 'code' in error && error.code === 'P2002') return NextResponse.json({ error: 'These supplier contact details are already registered. Contact FreshPick for help.' }, { status: 409 });
    console.error('Supplier registration failed', error);
    return NextResponse.json({ error: 'Unable to save your supplier application. Please retry.' }, { status: 500 });
  }
}

export const POST = withRateLimit(handleRegister, 'auth');
