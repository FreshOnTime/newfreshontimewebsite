import DiscoveryHero from '@/components/listings/DiscoveryHero';
import { pagePhotos } from '@/lib/pagePhotos';
import Link from "next/link";
import { privateMetadata } from "@/lib/seo";
import { id } from "@/lib/growthPlatform";
import GuestQuotes from "./GuestQuotes";
export const metadata = {
  ...privateMetadata,
  title: "Guest food quotations | FreshPick",
};
export default async function GuestPage({
  searchParams,
}: {
  searchParams: Promise<{ supplier?: string; kind?: string }>;
}) {
  const p = await searchParams;
  const direct = id.safeParse(p.supplier);
  return (
    <div className="fp26-shell fp-growth-page py-8 space-y-6">
      <DiscoveryHero eyebrow={<Link href="/makers">Food businesses</Link>} title="Get food quotes" description="Choose up to five businesses, verify your email and compare replies here. No account required. A request does not place an order." photo={pagePhotos.guestQuotes}><div className="fpl-hero-links"><a href="#quote-inbox">Check my quotes</a></div></DiscoveryHero>
      <GuestQuotes
        direct={direct.success ? direct.data : undefined}
        initial={
          p.kind === "bulk"
            ? "bulk"
            : p.kind === "catering"
              ? "catering"
              : "custom"
        }
      />
      <p>
        Already using a FreshPick account?{" "}
        <Link className="underline" href="/requests">
          View account requests
        </Link>
      </p>
    </div>
  );
}
