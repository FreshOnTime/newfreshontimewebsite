import { type Prisma } from '@prisma/client';
import { publicMakerWhere, makerItemPath } from '@/lib/makers';
import { publicProspectWhere } from '@/lib/discovery';
import { publishedContentWhere } from '@/lib/discoveryContent';
import { breakfastStopHref, breakfastStops } from '@/lib/breakfastTrail';

export async function sharedCollection(db: Prisma.TransactionClient, token: string) {
  const collection = await db.discoveryCollection.findFirst({
    where: { shareToken: token, user: { isBanned: false } },
    select: { id: true, title: true, hrefs: true },
  });
  if (!collection) return null;
  const handles: string[] = [],
    items: { handle: string; slug: string }[] = [],
    places: string[] = [];
  for (const href of collection.hrefs.slice(0, 50)) {
    const a = href.split('/');
    if (a[1] === 'makers' && a.length === 3) handles.push(a[2]);
    else if (a[1] === 'makers' && a[3] === 'items' && a.length === 5) items.push({ handle: a[2], slug: a[4] });
    else if (a[1] === 'places' && a.length === 3) places.push(a[2]);
  }
  const [businesses, products, prospects, dishes] = await Promise.all([
    db.supplier.findMany({
      where: { ...publicMakerWhere, makerHandle: { in: handles } },
      select: { name: true, makerHandle: true },
    }),
    items.length
      ? db.makerItem.findMany({
          where: {
            published: true,
            moderationBlocked: false,
            supplier: publicMakerWhere,
            OR: items.map((x) => ({ slug: x.slug, supplier: { makerHandle: x.handle } })),
          },
          select: { name: true, slug: true, supplier: { select: { makerHandle: true } } },
        })
      : Promise.resolve([]),
    db.discoveryProspect.findMany({
      where: { ...publicProspectWhere, id: { in: places } },
      select: { id: true, name: true },
    }),
    db.discoveryContent.findMany({
      where: {
        ...publishedContentWhere,
        kind: 'dish',
        slug: { in: collection.hrefs.filter((h) => h.startsWith('/food-atlas/')).map((h) => h.slice(12)) },
      },
      select: { slug: true, title: true },
    }),
  ]);
  const visible = new Map<string, string>();
  for (const b of businesses) if (b.makerHandle) visible.set('/makers/' + b.makerHandle, b.name);
  for (const p of products) visible.set(makerItemPath(p.supplier.makerHandle, p.slug), p.name);
  for (const p of prospects) visible.set('/places/' + p.id, p.name);

  for (const d of dishes) visible.set('/food-atlas/' + d.slug, d.title);
  for (const stop of breakfastStops) visible.set(breakfastStopHref(stop.id), stop.name);
  const options = collection.hrefs.flatMap((href) =>
    visible.has(href) ? [{ href, name: visible.get(href)! }] : [],
  );
  return { id: collection.id, title: collection.title, options };
}

export async function pollResults(
  db: Prisma.TransactionClient,
  collectionId: string,
  options: { href: string }[],
) {
  const rows = await db.collectionVote.groupBy({
    by: ['href'],
    where: { collectionId, href: { in: options.map((o) => o.href) } },
    _count: true,
  });
  return Object.fromEntries(rows.map((row) => [row.href, row._count]));
}
