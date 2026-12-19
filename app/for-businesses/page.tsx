import BusinessGuideNav from '@/components/discovery/BusinessGuideNav';
import {ListingLookup} from '@/components/discovery/BusinessAcquisition';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { SectionHeading } from '@/components/discovery/Editorial';
import BusinessExplorer from '@/components/discovery/BusinessExplorer';
import { pageMetadata } from '@/lib/seo';
export const metadata = pageMetadata({
  path: '/for-businesses',
  title: 'List Your Local Business in Sri Lanka',
  description:
    'List your independent brand, shop, restaurant or creative business. Publish products and connect directly with customers.',
});
export const dynamic = 'force-dynamic';
export default function Businesses() {
  return (
    <div className="fp26-shell fp-business-page fp2-business-page pb-12">
      <section className="fp-business-hero">
        <div>
          <p className="fp26-label">FreshPick for Business</p>
          <h1>Give your business a local storefront.</h1>
          <p className="fp26-deck">
            Share your location, hours and what you offer. They can reach you directly on WhatsApp,
            Instagram or your website.
          </p>
          <div className="flex flex-wrap gap-4 mt-6">
            <Link className="fp26-action" href="/join">
              Get started for free <ArrowUpRight size={18} />
            </Link>
            <Link className="fp26-textlink" href="/auth/login?redirect=%2Fdashboard%2Fbusiness-onboarding">
              Resume your setup
            </Link>
          </div>
          <p className="fp26-meta mt-4">Applications are free. We review each business before it can publish.</p>
        </div>
        <figure>
          <Image
            src="/images/editorial/fish-buns.webp"
            alt="Tray of golden Sri Lankan fish buns with one split open"
            fill
            priority
            sizes="(max-width:760px) 100vw,48vw"
          />
        </figure>
      </section>

      <details className="my-6 rounded-xl border border-border px-5">
        <summary className="cursor-pointer py-4 font-semibold">Find a setup guide for your business type</summary>
        <BusinessGuideNav />
      </details>
      <ListingLookup />
      <section className="fp26-guide-section" aria-labelledby="business-ready-title">
        <h2 id="business-ready-title" className="font-heading text-3xl">
          What you need to get listed
        </h2>
        <ol className="fp26-steps">
          {[
            ['01', 'Create an account', 'Register with your email. You won’t need a credit card.'],
            [
              '02',
              'Apply for review',
              'Choose a category and enter your business name, town and contact phone number.',
            ],
            [
              '03',
              'Publish your page',
              'After approval, add photos, contact links and any relevant listings in Business Studio.',
            ],
          ].map(([n, title, description]) => (
            <li key={n}>
              <p className="fp26-label">{n}</p>
              <h3>{title}</h3>
              <p>{description}</p>
            </li>
          ))}
        </ol>
        <a download className="fp26-textlink" href="/resources/food-business-setup-checklist.txt">
          Download the setup checklist (TXT)
        </a>
      </section>
      <BusinessExplorer />
      <section className="fp26-guide-section fp-business-types">
        <SectionHeading title="See where customers can find you" />
        <div className="fp-business-type-grid">
          {[
            {
              title: 'Restaurants & cafés',
              desc: 'Browse places to eat and drink.',
              image: '/images/editorial/kottu.webp',
              alt: 'Chicken kottu with lime and a side of curry gravy',
              href: '/eat-drink',
            },
            {
              title: 'Bakers & independent makers',
              desc: 'Find bakers and small-batch sweet makers.',
              image: '/images/editorial/sweet-plate.webp',
              alt: 'Kokis, kalu dodol and kavum with tea',
              href: '/explore/bakeries',
            },
            {
              title: 'Speciality food brands',
              desc: 'See products from Sri Lankan food makers.',
              image: '/images/editorial/recipe-ingredients.webp',
              alt: 'Spices and ingredients',
              href: '/food-products',
            },
          ].map((item) => (
            <Link href={item.href} className="fp-business-type-card" key={item.href}>
              <div>
                <Image src={item.image} alt={item.alt} fill sizes="(max-width:760px) 100vw,33vw" />
              </div>
              <section>
                <h3>{item.title}</h3>
                <p>{item.desc}</p>
                <span className="fp26-textlink">
                  Explore listings <ArrowUpRight size={16} />
                </span>
              </section>
            </Link>
          ))}
        </div>
        <div className="fp-business-live-note">
          <p>
            <strong>Run a food truck or pop-up?</strong> Apply for a business profile, then request Live access in
            Business Studio to publish your public serving stops.
          </p>
          <Link href="/live" className="fp26-textlink">
            Explore FreshPick Live <ArrowUpRight size={16} />
          </Link>
        </div>
      </section>
      <section className="fp26-guide-section">
        <SectionHeading title="Frequently asked questions" />
        <div className="fp-discovery-answers">
          {[
            [
              'Who can list a business?',
              'Restaurants, cafés, bakeries, food brands, homemade and artisan producers, grocery stores, farms, caterers, food trucks, pop-ups, lifestyle brands, retailers, artisans and other local businesses can apply. Create an account first, then choose your primary business type and multiple specialities in guided setup.',
            ],
            [
              'Can I publish articles?',
              'After approval, your Business Studio lets you publish articles, menu items or products and manage your public profile. Articles can be discovered through the Journal and search.',
            ],
            [
              'Does FreshPick take orders or reservations?',
              'No. Customers contact your business through the official links you provide. FreshPick does not handle bookings or payments.',
            ],
            ['What does a listing cost?', 'Creating an account and applying for a business profile is free.'],
            ['How can I share my menu?', 'You can share your digital menu using a downloadable QR code.'],
          ].map(([question, answer]) => (
            <details key={question}>
              <summary>{question}</summary>
              <p>{answer}</p>
            </details>
          ))}
        </div>
      </section>
      <section className="fp26-business-band fp-business-final">
        <div>
          <h2>Already listed on FreshPick?</h2>
          <p>Contact us to correct an existing listing or apply to publish your own profile.</p>
        </div>
        <div className="flex flex-wrap gap-4">
          <Link href="/join" className="fp26-action">
            Create a free account <ArrowUpRight size={16} />
          </Link>
          <Link href="/contact" className="fp26-textlink">
            Contact us
          </Link>
        </div>
      </section>
    </div>
  );
}
