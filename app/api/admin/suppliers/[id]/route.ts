import { NextResponse } from 'next/server';
import { z } from 'zod';
import { PaymentTerms, Supplier } from '@prisma/client';
import prisma from '@/lib/prisma';
import { inputIssue } from '@/lib/inputIssue';
import { requireAdmin, logAuditAction } from '@/lib/middleware/adminAuth';

const updateSchema = z.object({
  name: z.string().min(1).max(200).optional(),
  contactName: z.string().min(1).max(200).optional(),
  email: z.union([z.string().email(),z.literal('')]).optional(),
  reviewVersion: z.number().int().nonnegative().optional(),
  phone: z.union([z.string().min(3), z.literal('')]).optional(),
  address: z.object({
    street: z.string().max(200),
    city: z.string().max(100),
    state: z.string().max(100),
    zipCode: z.string().max(30),
    country: z.string().min(1),
  }).optional(),
  paymentTerms: z.enum(['net-15', 'net-30', 'net-60', 'net-90', 'cod', 'prepaid']).optional(),
  notes: z.string().max(1000).optional(),
  status: z.enum(['active', 'inactive']).optional(),
});

const supplierLabels = { name: 'Business name', contactName: 'Contact person', email: 'Email', phone: 'Phone', 'address.country': 'Country' };

// The UI uses hyphenated payment terms (net-30); the DB enum uses underscores (net_30).
function termsToDb(t: string): PaymentTerms {
  return t.replace('-', '_') as PaymentTerms;
}

function termsToApi(t: string): string {
  return t.replace('_', '-');
}

// Preserve the old API shape consumed by SupplierDialog/SuppliersPage.
function serializeSupplier(s: Supplier) {
  return {
    _id: s.id,
    name: s.name,
    contactName: s.contactName,
    email: s.email ?? '',
    phone: s.phone,
    address: {
      street: s.street ?? '',
      city: s.city ?? '',
      state: s.state ?? '',
      zipCode: s.zipCode ?? '',
      country: s.country ?? '',
    },
    paymentTerms: termsToApi(s.paymentTerms),
    notes: s.notes ?? undefined,
    status: s.status,
    applicationStatus: s.applicationStatus, reviewVersion:s.reviewVersion,
    createdAt: s.createdAt,
    updatedAt: s.updatedAt,
  };
}

export const GET = requireAdmin(async (_request, context: { params: Promise<{ id: string }> }) => {
  const { id } = await context.params;
  try {
    const supplier = await prisma.supplier.findUnique({ where: { id } });
    if (!supplier) {
      return NextResponse.json({ error: 'Supplier not found' }, { status: 404 });
    }

    return NextResponse.json({ supplier: serializeSupplier(supplier) });
  } catch (error) {
    console.error('Get supplier error:', error);
    return NextResponse.json({ error: 'Failed to fetch supplier' }, { status: 500 });
  }
});

export const PUT = requireAdmin(async (request, context: { params: Promise<{ id: string }> }) => {
  const { id } = await context.params;
  try {
    const body = await request.json();
    const data = updateSchema.parse(body);
    const before = await prisma.supplier.findUnique({ where: { id } });
    if (!before) {
      return NextResponse.json({ error: 'Supplier not found' }, { status: 404 });
    }

    if (data.reviewVersion !== undefined && data.reviewVersion !== before.reviewVersion) return NextResponse.json({error:'Business changed since you opened this form. Close it, refresh and try again.'},{status:409});
    if (data.status === 'active' && before.applicationStatus !== 'approved') return NextResponse.json({ error: 'Approve this supplier application before activating the account' }, { status: 409 });

    // Ensure unique email if changed
    if (data.email && data.email !== before.email) {
      const exists = await prisma.supplier.findFirst({
        where: {
          email: data.email,
          NOT: { id },
        },
      });
      if (exists) {
        return NextResponse.json({ error: 'Email already in use' }, { status: 400 });
      }
    }

    // A number or city on file can be changed here but not blanked.
    if (data.phone === '' && before.phone) return NextResponse.json({ error: 'Enter a phone number' }, { status: 400 });
    if (data.address && !data.address.city.trim() && before.city) return NextResponse.json({ error: 'Enter a city' }, { status: 400 });

    const changed = await prisma.supplier.updateMany({
      where: { id, reviewVersion: before.reviewVersion },
      data: {
        reviewVersion: { increment: 1 },
        ...(data.name !== undefined ? { name: data.name } : {}),
        ...(data.contactName !== undefined ? { contactName: data.contactName } : {}),
        ...(data.email !== undefined ? { email: data.email || null } : {}),
        ...(data.phone !== undefined ? { phone: data.phone } : {}),
        ...(data.address !== undefined
          ? {
              street: data.address.street,
              city: data.address.city,
              state: data.address.state,
              zipCode: data.address.zipCode,
              country: data.address.country,
            }
          : {}),
        ...(data.paymentTerms !== undefined ? { paymentTerms: termsToDb(data.paymentTerms) } : {}),
        ...(data.notes !== undefined ? { notes: data.notes } : {}),
        ...(data.status !== undefined ? { status: data.status } : {}),
        ...(data.status==='inactive'?{makerPublished:false}:{}),
      },
    });

    if (changed.count !== 1) return NextResponse.json({ error: 'Supplier changed. Refresh before saving.' }, { status: 409 });
    const updated = await prisma.supplier.findUniqueOrThrow({ where: { id } });
    const serializedBefore = serializeSupplier(before);
    const serializedUpdated = serializeSupplier(updated);

    await logAuditAction(
      request.user!.userId,
      'update',
      'supplier',
      id,
      serializedBefore as unknown as Record<string, unknown>,
      serializedUpdated as unknown as Record<string, unknown>,
      request
    );
    return NextResponse.json({ supplier: serializedUpdated });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: inputIssue(error, supplierLabels), details: error.errors }, { status: 400 });
    }
    console.error('Update supplier error:', error);
    return NextResponse.json({ error: 'Failed to update supplier' }, { status: 500 });
  }
});

export const DELETE = requireAdmin(async (request, context: { params: Promise<{ id: string }> }) => {
  const { id } = await context.params;
  try {
    const before = await prisma.supplier.findUnique({ where: { id } });
    if (!before) {
      return NextResponse.json({ error: 'Supplier not found' }, { status: 404 });
    }

    await prisma.supplier.delete({ where: { id } });
    await logAuditAction(
      request.user!.userId,
      'delete',
      'supplier',
      id,
      serializeSupplier(before) as unknown as Record<string, unknown>,
      undefined,
      request
    );
    return NextResponse.json({ message: 'Supplier deleted' });
  } catch (error) {
    console.error('Delete supplier error:', error);
    return NextResponse.json({ error: 'Failed to delete supplier' }, { status: 500 });
  }
});
