import type { Prisma } from '@prisma/client';
import { z } from 'zod';
import prisma from '@/lib/prisma';
import { adminDataError } from '@/lib/adminApiErrors';
import { requireAdminSimple, validateOrigin } from '@/lib/middleware/adminAuth';
import { resolveMakerContacts } from '@/lib/makerContacts';
import { makerItemPath, publicMakerWhere } from '@/lib/makers';

const filters = z.object({
  page: z.coerce.number().int().min(1).max(100000).default(1),
  search: z.string().trim().max(120).optional(),
  business: z.string().trim().min(1).max(128).optional(),
  visibility: z.enum(['public', 'private', 'unpublished']).optional(),
});

const unpublish = z.object({
  id: z.string().min(1).max(128),
  updatedAt: z.string().datetime(),
  action:z.enum(['restrict','restore']).default('restrict'),
});

const headers = { 'Cache-Control': 'private, no-store' };
const pageSize = 20;

export const GET = requireAdminSimple(async request => {
  const parsed = filters.safeParse(Object.fromEntries(new URL(request.url).searchParams));
  if (!parsed.success) return Response.json({ error: 'Invalid listing filters.' }, { status: 400, headers });

  const { page, search, business, visibility } = parsed.data;
  const where: Prisma.MakerItemWhereInput = {
    ...(business && { supplierId: business }),
    ...(search && { OR: [
      { name: { contains: search, mode: 'insensitive' } },
      { supplier: { name: { contains: search, mode: 'insensitive' } } },
    ] }),
    ...(visibility === 'public' && { published: true, supplier: publicMakerWhere }),
    ...(visibility === 'private' && { published: true, supplier: { isNot: publicMakerWhere } }),
    ...(visibility === 'unpublished' && { published: false }),
  };

  try {
    const [items, total] = await Promise.all([
      prisma.makerItem.findMany({
        where,
        orderBy: [{ updatedAt: 'desc' }, { id: 'desc' }],
        skip: (page - 1) * pageSize,
        take: pageSize,
        select: {
          id: true, name: true, slug: true, kind: true, description: true, price: true,
          published: true, moderationBlocked:true, updatedAt: true,
          supplier: { select: {
            id: true, name: true, makerHandle: true, makerPublished: true, makerAllowNoContact:true,businessType:true,
            makerWhatsApp: true, businessPublicPhone:true,businessPublicEmail:true,businessWebsite:true,businessInstagram:true,businessFacebook:true,businessTikTok:true,status: true, applicationStatus: true,
          } },
        },
      }),
      prisma.makerItem.count({ where }),
    ]);

    return Response.json({
      items: items.map(({ supplier, slug, ...item }) => {
        const publicPage = supplier.status === publicMakerWhere.status &&
          supplier.applicationStatus === publicMakerWhere.applicationStatus &&
          supplier.makerPublished && supplier.makerHandle !== null && (Object.values(resolveMakerContacts(supplier)).some(Boolean)||(supplier.makerAllowNoContact&&['maker','mobile_food'].includes(supplier.businessType)));
        return {
          ...item,
          price: item.price?.toString() ?? null,
          business: { id: supplier.id, name: supplier.name },
          visibility: !item.published ? 'unpublished' : publicPage ? 'public' : 'private',
          publicUrl: item.published && publicPage ? makerItemPath(supplier.makerHandle, slug) : null,
        };
      }),
      pagination: { total, pages: Math.ceil(total / pageSize) },
    }, { headers });
  } catch (error) {
    return adminDataError(error, 'Unable to load product listings. Please try again.');
  }
});

export const PATCH = requireAdminSimple(async request => {
  if (!validateOrigin(request)) return Response.json({ error: 'Invalid request origin.' }, { status: 403, headers });
  const parsed = unpublish.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: 'A listing and its last updated time are required.' }, { status: 400, headers });
  const { id, updatedAt,action } = parsed.data;

  try {
    const status = await prisma.$transaction(async tx => {
      const current = await tx.makerItem.findUnique({ where: { id }, select: { published: true, moderationBlocked:true, updatedAt: true } });
      if (!current) return 404;
      const blocked=action==='restrict';
      if(current.moderationBlocked===blocked&&!current.published)return 200;
      if (current.updatedAt.getTime() !== new Date(updatedAt).getTime()) return 409;

      const changed = await tx.makerItem.updateMany({
        where: { id, updatedAt: current.updatedAt },
        data: { published: false,moderationBlocked:blocked },
      });
      if (!changed.count) return 409;

      await tx.auditLog.create({
        data: {
          userId: request.user!.userId, action: blocked?'restrict':'restore', resourceType: 'maker_item', resourceId: id,
          before: { published: current.published, moderationBlocked:current.moderationBlocked }, after: { published: false, moderationBlocked:blocked },
        },
      });
      return 200;
    });

    if (status === 404) return Response.json({ error: 'This listing no longer exists.' }, { status, headers });
    if (status === 409) return Response.json({ error: 'This listing changed. Refresh the list before trying again.' }, { status, headers });
    return Response.json({ ok: true }, { headers });
  } catch (error) {
    return adminDataError(error, 'Unable to unpublish the listing. Please try again.');
  }
});
