import Link from 'next/link';
import prisma from '@/lib/prisma';
import { sponsoredBusinesses } from '@/lib/sponsorship';

export default async function SponsoredBusinesses() {
  const sponsors = await prisma.supplier.findMany({
    where: sponsoredBusinesses(),
    select: {id:true, makerHandle:true, makerTown:true, name:true},
    orderBy: [{sponsoredUntil:'asc'}, {id:'asc'}],
    take: 3,
  }).catch(() => []);
  if (!sponsors.length) return null;
  return <aside className="my-8 rounded-2xl border p-5" aria-label="Sponsored businesses">
    <p className="mb-3 text-sm text-muted-foreground">Paid placements from local businesses</p>
    <ul className="grid gap-4 sm:grid-cols-3">{sponsors.map(s =>
      <li key={s.id} className="break-words">
        <span className="block text-xs font-semibold uppercase tracking-wide">Sponsored</span>
        <Link className="mt-1 block font-semibold underline" rel="sponsored" href={'/makers/'+s.makerHandle}>{s.name}</Link>
        {s.makerTown && <p className="text-sm">{s.makerTown}</p>}
      </li>
    )}</ul>
  </aside>;
}
