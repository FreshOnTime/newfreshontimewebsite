import DiscoveryHero from '@/components/listings/DiscoveryHero';
import { pagePhotos } from '@/lib/pagePhotos';
import Link from "next/link";
import { cache } from "react";
import { readPublishedContent, contentPath } from "@/lib/discoveryContent";
import { pageMetadata } from "@/lib/seo";
export const dynamic = "force-dynamic";
const load = cache(() => readPublishedContent("ingredient"));
export async function generateMetadata() {
  return {
    ...pageMetadata({
      title: "Sri Lankan ingredient index",
      description:
        "Explore reviewed ingredient names, cooking methods, culinary context and related Sri Lankan dishes.",
      path: "/ingredients",
    }),
    ...(!(await load()).length
      ? { robots: { index: false, follow: true } }
      : {}),
  };
}
export default async function Index() {
  const items = await load();
  return (
    <div className="fp26-shell">
      <DiscoveryHero eyebrow={<Link href="/food-atlas">Food Atlas</Link>} title="Sri Lankan ingredients" photo={pagePhotos.ingredients}/>
      <div className="fp26-reading">
        {!items.length && (
          <p>
            No ingredient profiles have completed review yet. Browse the{" "}
            <Link href="/food-atlas">dish index</Link> for published
            definitions.
          </p>
        )}
        {items.map((i) => (
          <section key={i.slug}>
            <h2>
              <Link href={contentPath(i.kind, i.slug)}>{i.title}</Link>
            </h2>
            <p>{i.summary}</p>
          </section>
        ))}
      </div>
    </div>
  );
}
