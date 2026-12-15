import Link from 'next/link';
import { notFound } from 'next/navigation';
import prisma from '@/lib/prisma';
import { sharedCollection, pollResults } from '@/lib/sharedCollection';
import CollectionPoll from '@/components/discovery/CollectionPoll';
import { privateMetadata } from '@/lib/seo';
import { shareToken } from '@/lib/discoveryCollections';
export const dynamic = 'force-dynamic';
export const metadata = { ...privateMetadata, title: 'Shared food collection', referrer: 'no-referrer' as const };
export default async function SharedCollection({ params }: { params: Promise<{ slug: string }> }) {
  const { slug: token } = await params;
  if (!shareToken.safeParse(token).success) notFound();

  const collection = await sharedCollection(prisma, token);
  if (!collection) notFound();
  const totals = await pollResults(prisma, collection.id, collection.options);
  return (
    <div className="fp26-shell py-10 space-y-6">
      <header className="fp-growth-hero p-6">
        <p className="fp26-label">Shared FreshPick collection</p>
        <h1 className="font-serif text-4xl break-words">{collection.title}</h1>
        <p>
          Pick a favourite together. Each member has one vote and can change it. Everyone with the link can see
          totals.
        </p>
      </header>
      {collection.options.length ? (
        <CollectionPoll key={token} token={token} options={collection.options} totals={totals} />
      ) : (
        <p>No public picks are available in this collection.</p>
      )}
      <Link href="/discover" className="fp26-action">
        Explore FreshPick
      </Link>
    </div>
  );
}
