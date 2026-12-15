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
      <header className="fp-growth-hero space-y-3">
        <Link className="fp26-label underline" href="/makers">
          Food businesses
        </Link>
        <h1 className="font-serif text-4xl md:text-5xl">Get food quotes</h1>
        <p className="max-w-2xl">
          Choose up to five businesses, verify your email and compare replies
          here. No account required. A request does not place an order.
        </p>
        <a
          className="inline-flex min-h-11 items-center underline"
          href="#quote-inbox"
        >
          Check my quotes
        </a>
      </header>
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
