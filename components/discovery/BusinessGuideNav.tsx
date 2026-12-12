import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { businessGuides, guidePath } from "@/lib/businessGuides";
export default function BusinessGuideNav({ current }: { current?: string }) {
  return (
    <nav className="fp26-guide-section" aria-labelledby="business-guides-title">
      <h2 className="font-heading text-3xl" id="business-guides-title">
        {current ? "More business guides" : "What do you sell?"}
      </h2>
      {!current && (
        <p className="mt-2">
          Choose a guide for examples of customer enquiries and a checklist for
          your first listing.
        </p>
      )}
      <div className="mt-4 grid sm:grid-cols-2 lg:grid-cols-3 gap-x-7">
        {businessGuides
          .filter((g) => g.slug !== current)
          .map((g) => (
            <Link
              key={g.slug}
              className="flex justify-between items-center gap-3 border-b py-4 font-semibold hover:underline"
              href={guidePath(g)}
            >
              {g.label}
              <ArrowUpRight size={18} />
            </Link>
          ))}
      </div>
    </nav>
  );
}
