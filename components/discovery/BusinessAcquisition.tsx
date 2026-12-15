"use client";
import { useState, type FormEvent } from "react";
import Link from "next/link";
import { Copy, ArrowUpRight, Search } from "lucide-react";
import { trackAcquisition } from "@/lib/acquisitionAnalytics";

type Listing = {
  name: string;
  area: string | null;
  href: string;
  claim: boolean;
};
export function ListingLookup({ join = "/join" }: { join?: string }) {
  const [results, show] = useState<Listing[] | null>(null);
  const [busy, lock] = useState(false);
  const [error, fail] = useState("");
  async function lookup(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const name = String(new FormData(e.currentTarget).get("name")).trim();
    lock(true);
    fail("");
    show(null);
    try {
      const response = await fetch("/api/discovery/listing-lookup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });
      const body = await response.json();
      if (!response.ok) throw Error(body.error || "Please try again later.");
      show(body.results);
      trackAcquisition("listing_search");
    } catch (e) {
      fail(
        e instanceof Error ? e.message : "Search unavailable. Please retry.",
      );
    } finally {
      lock(false);
    }
  }
  return (
    <section
      className="my-8 grid gap-5 rounded-2xl bg-[#eff7e6] p-5 sm:p-8 lg:grid-cols-2 items-start text-[#19271f]"
      aria-labelledby="lookup-title"
    >
      <div>
        <h2 className="font-heading text-3xl" id="lookup-title">
          Already on FreshPick?
        </h2>
        <p className="mt-2 max-w-md">
          Find your public listing before creating another. Owners can request a
          review to claim a directory entry.
        </p>
      </div>
      <div className="min-w-0">
        <form onSubmit={lookup}>
          <label className="font-semibold" htmlFor="lookup-name">
            Business name
          </label>
          <div className="mt-2 flex flex-wrap gap-2">
            <input
              id="lookup-name"
              className="w-full flex-1 min-w-[9rem] min-h-12 border rounded-lg bg-white px-3"
              type="search"
              name="name"
              minLength={2}
              maxLength={80}
              required
              readOnly={busy}
              onChange={() => {
                show(null);
                fail("");
              }}
            />
            <button className="fp26-action" disabled={busy}>
              <Search size={17} />
              {busy ? "Searching…" : "Find listing"}
            </button>
          </div>
        </form>
        {error && (
          <p role="alert" className="mt-3">
            {error}
          </p>
        )}
        {results && (
          <>
            <p role="status" className="mt-3 text-sm">
              {results.length
                ? "Showing up to five business pages and five claimable listings. Refine the name if needed."
                : "No matching public pages or claimable listings found."}
            </p>
            <ul>
              {results.map((r) => (
                <li
                  className="flex items-center flex-wrap gap-2 justify-between border-b py-3"
                  key={r.href}
                >
                  <span className="[overflow-wrap:anywhere]">
                    {r.name}
                    {r.area ? " · " + r.area : ""}
                  </span>
                  <Link
                    className="fp26-textlink"
                    href={r.href}
                    onClick={() => {
                      if (r.claim) trackAcquisition("listing_claim_start");
                    }}
                  >
                    {r.claim ? "Request ownership" : "View profile"}
                    <ArrowUpRight size={16} />
                  </Link>
                </li>
              ))}
            </ul>
            <Link className="fp26-textlink mt-3" href={join}>
              Apply for a new listing
            </Link>
          </>
        )}
        <p className="mt-3 text-sm">
          Need to correct a listing?{" "}
          <Link className="underline" href="/contact?source=producers">
            Contact FreshPick
          </Link>
        </p>
      </div>
    </section>
  );
}
export function GuideActions({ join, url }: { join: string; url: string }) {
  const [status, update] = useState<"copied" | "manual">();
  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      update("copied");
      trackAcquisition("business_invite_copied");
    } catch {
      update("manual");
    }
  }
  return (
    <div className="mt-6">
      <div className="flex flex-wrap gap-4 items-center">
        <Link
          className="fp26-action"
          href={join}
          onClick={() => trackAcquisition("business_guide_start")}
        >
          Start a free application <ArrowUpRight size={16} />
        </Link>
        <button
          className="inline-flex items-center gap-2 min-h-11 underline"
          onClick={copy}
        >
          <Copy size={16} />
          Copy owner invite link
        </button>
      </div>
      <div role="status">
        {status === "copied" ? (
          "Guide link copied. Share it with a business owner."
        ) : status === "manual" ? (
          <label>
            Copy the invitation link
            <input
              className="block w-full bg-white text-black rounded-lg p-3"
              readOnly
              value={url}
              onFocus={(e) => e.target.select()}
            />
          </label>
        ) : null}
      </div>
    </div>
  );
}
