import { NextResponse } from 'next/server';
import type { Prisma } from '@prisma/client';
import { z } from 'zod';
import prisma from '@/lib/prisma';
import { publicMakerWhere, makerItemPath } from '@/lib/makers';
import { requireAdminSimple } from '@/lib/middleware/adminAuth';

const pageSize = 20;
const headers = { 'Cache-Control': 'private, no-store' };
const filters = z.object({
  page: z.coerce.number().int().min(1).max(100000).default(1),
  search: z.string().trim().max(120).default(''),
  visibility: z.enum(['all', 'public', 'hidden']).default('all'),
  business: z.string().min(1).max(120).optional(),
});

const publicListingWhere = { published: true, supplier: publicMakerWhere } satisfies Prisma.MakerItemWhereInput;

export const GET = requireAdminSimple(async request => {
  const parsed = filters.safeParse(Object.fromEntries(request.nextUrl.searchParams));
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid listing filters.' }, { status: 400, headers });
  }

  const { page, search, visibility, business } = parsed.data;
  const where: Prisma.MakerItemWhereInput = {};
  if (search) {
    const contains = { contains: search, mode: 'insensitive' } as const;
    where.OR = [{ name: contains }, { supplier: { name: contains } }];
  }
  if (business) where.supplierId = business;
  if (visibility === 'public') where.AND = publicListingWhere;
  if (visibility === 'hidden') where.NOT = publicListingWhere;

  const [items, total] = await prisma.$transaction([
    prisma.makerItem.findMany({
      where,
      orderBy: [{ updatedAt: 'desc' }, { id: 'asc' }],
      skip: (page - 1) * pageSize,
      take: pageSize,
      select: {
        id: true,
        slug: true,
        name: true,
        description: true,
        kind: true,
        price: true,
        published: true,
        updatedAt: true,
        supplier: {
          select: {
            id: true,
            name: true,
            status: true,
            applicationStatus: true,
            makerPublished: true,
            makerHandle: true,
            makerWhatsApp: true,
          },
        },
      },
    }),
    prisma.makerItem.count({ where }),
  ]);

  const listings = items.map(({ slug, price, published, supplier, ...item }) => {
    const publicPage = supplier.status === publicMakerWhere.status
      && supplier.applicationStatus === publicMakerWhere.applicationStatus
      && supplier.makerPublished === publicMakerWhere.makerPublished
      && supplier.makerWhatsApp !== null
      && supplier.makerHandle !== null;

    return {
      ...item,
      price: price?.toString() ?? null,
      business: { id: supplier.id, name: supplier.name },
      visibility: !published ? 'hidden' : publicPage ? 'public' : 'private_business',
      publicPath: published && publicPage ? makerItemPath(supplier.makerHandle, slug) : null,
    };
  });

  return NextResponse.json({
    listings, page, total, pages: Math.max(1, Math.ceil(total / pageSize)),
  }, { headers });
});
