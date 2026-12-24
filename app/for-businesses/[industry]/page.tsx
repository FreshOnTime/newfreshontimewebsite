import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  businessGuides,
  findGuide,
  guidePath,
  signupPath,
} from "@/lib/businessGuides";
import { absoluteUrl } from "@/lib/config/site";
import { pageMetadata, breadcrumbJsonLd, serializeJsonLd } from "@/lib/seo";
import BusinessGuideNav from "@/components/discovery/BusinessGuideNav";
import {
  GuideActions,
  ListingLookup,
} from "@/components/discovery/BusinessAcquisition";

type Props = { params: Promise<{ industry: string }> };
export const dynamicParams = false;
export const generateStaticParams = () =>
  businessGuides.map((g) => ({ industry: g.slug }));
async function guide(params: Props["params"]) {
  const g = findGuide((await params).industry);
  if (!g) notFound();
  return g;
}
export async function generateMetadata({ params }: Props) {
  const g = await guide(params);
  return pageMetadata({
    path: guidePath(g),
    title: g.title,
    description: g.intro,
    image: "/images/editorial/" + g.image + ".webp",
  });
}
export default async function OwnerGuide({ params }: Props) {
  const g = await guide(params),
    join = signupPath(g);
  return (
    <div className="fp26-shell fp-business-page fp2-business-page pb-12">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeJsonLd(
            breadcrumbJsonLd([
              { name: "FreshPick", path: "/" },
              { name: "For businesses", path: "/for-businesses" },
              { name: g.label, path: guidePath(g) },
            ]),
          ),
        }}
      />
      <section className="fp-business-hero">
        <div>
          <Link className="fp26-label !text-fp-green-ink underline" href="/for-businesses">
            FreshPick for Business
          </Link>
          <h1>{g.title}</h1>
          <p className="fp26-deck">{g.intro}</p>
          <GuideActions join={join} url={absoluteUrl(guidePath(g))} />
          <p className="fp26-meta mt-4">
            Apply with your business name, town and contact number. After
            approval, you decide when to publish.
          </p>
        </div>
        <figure>
          <Image
            priority
            src={"/images/editorial/" + g.image + ".webp"}
            alt=""
            sizes="(max-width:760px) 100vw,48vw"
            fill
          />
        </figure>
      </section>
      <section className="fp26-guide-section">
        <p className="fp26-label">Example customer enquiry</p>
        <blockquote className="mt-3 mb-8 text-2xl sm:text-4xl font-heading max-w-3xl leading-tight">
          “{g.question}”
        </blockquote>
        <h2 className="font-semibold text-xl">
          What to include in your first listing
        </h2>
        <ol className="fp26-steps mt-4">
          {g.steps.map((step, i) => (
            <li key={step}>
              <p className="fp26-label">0{i + 1}</p>
              <p>{step}</p>
            </li>
          ))}
        </ol>
        <div className="flex gap-5 flex-wrap">
          <Link className="fp26-textlink" href={join}>
            Create your profile
          </Link>
          <Link className="fp26-textlink" href="/dashboard/business-onboarding">
            Resume setup
          </Link>
        </div>
      </section>
      <ListingLookup join={join} />
      <BusinessGuideNav current={g.slug} />
    </div>
  );
}
