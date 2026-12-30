import { pagePhotos } from '@/lib/pagePhotos';
import BusinessGuideNav from '@/components/discovery/BusinessGuideNav';
import {ListingLookup} from '@/components/discovery/BusinessAcquisition';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import styles from '@/components/discovery/business.module.css';
import BusinessExplorer from '@/components/discovery/BusinessExplorer';
import { pageMetadata } from '@/lib/seo';
export const metadata = pageMetadata({
  path: '/for-businesses',
  title: 'List Your Local Business in Sri Lanka',
  description:
    'List your restaurant, grocery store, farm or food brand. Publish products and connect directly with customers.',
});
export const dynamic = 'force-dynamic';
export default function Businesses() {
  return (
    <div className="fp26-shell fp-business-page fp2-business-page pb-12">
      <section className="fp-business-hero">
        <div>
          <p className="fp26-label">FreshPick for Business</p>
          <h1>Put your food on the map.</h1>
          <p className="fp26-deck">
            Show customers your menu, prices and opening hours. Let them reach you directly on WhatsApp,
            Instagram or your website.
          </p>
          <div className="flex flex-wrap gap-4 mt-6">
            <Link className="fp26-action" href="/join">
              Get started for free <ArrowUpRight size={18} />
            </Link>
            <Link className="fp26-textlink" href="/dashboard/business-onboarding">
              Resume your setup
            </Link>
          </div>
          <p className="fp26-meta mt-4">Applications are free. We review each business before it can publish.</p>
        </div>
        <figure>
          <Image
            src={pagePhotos.forBusinesses}
            alt="A chef chopping herbs in a restaurant kitchen"
            fill
            priority
            sizes="(max-width:760px) 100vw,48vw"
          />
        </figure>
      </section>

      <BusinessExplorer />

      <section className={styles.steps} aria-labelledby="business-ready-title">
        <div className={styles.head}>
          <h2 id="business-ready-title">Three steps to get listed.</h2>
          <a download className="fp26-textlink" href="/resources/food-business-setup-checklist.txt">
            Download the setup checklist (TXT)
          </a>
        </div>
        <ol>
          {[
            ['Create an account', 'Register with your email. You won’t need a credit card.'],
            ['Apply for review', 'Tell us your business type, name, town and phone number.'],
            ['Publish your page', 'Once approved, add photos, contact links and your menu or products, then publish.'],
          ].map(([title, description], i) => (
            <li key={title}>
              <span aria-hidden="true">{i + 1}</span>
              <h3>{title}</h3>
              <p>{description}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className={styles.places} aria-labelledby="business-places-title">
        <div className={styles.head}>
          <h2 id="business-places-title">See where customers find you.</h2>
        </div>
        <div className={styles.placeGrid}>
          {[
            { title: 'Restaurants & cafés', desc: 'Places to eat and drink, by town.', image: '/images/editorial/dining.webp', href: '/eat-drink' },
            { title: 'Bakeries', desc: 'Bread, cakes and home bakers.', image: '/images/editorial/fish-buns.webp', href: '/explore/bakeries' },
            { title: 'Food products', desc: 'What Sri Lankan makers are selling.', image: '/images/home/market-pantry.webp', href: '/food-products' },
          ].map((item) => (
            <Link href={item.href} className={'fp-business-type-card ' + styles.place} key={item.href}>
              <Image src={item.image} alt="" fill sizes="(max-width:760px) 100vw,33vw" />
              <span className={styles.placeText}>
                <strong>{item.title}</strong>
                <span>{item.desc}</span>
              </span>
              <ArrowUpRight size={22} aria-hidden="true" />
            </Link>
          ))}
        </div>
        <p className={styles.truck}>
          <strong>Run a food truck or pop-up?</strong> After approval you can also share where you are serving on{' '}
          <Link href="/live">FreshPick Live</Link>.
        </p>
      </section>

      <BusinessGuideNav />
      <ListingLookup />

      <section className={styles.faq} aria-labelledby="business-faq-title">
        <h2 id="business-faq-title">Questions owners ask.</h2>
        <div className="fp-discovery-answers">
          {[
            [
              'Who can list a business?',
              'Restaurants, cafés, bakeries, food brands, homemade and artisan producers, grocery stores, farms, caterers, food trucks, pop-ups and other food businesses can apply. Create an account first, then choose your primary business type and multiple specialities in guided setup.',
            ],
            [
              'Can I publish articles?',
              'After approval, your Business Studio lets you publish articles, menu items or products and manage your public profile. Articles can be discovered through the Journal and search.',
            ],
            [
              'Does FreshPick take orders or bookings?',
              'You choose whether customers can ask about orders, bookings or both. Their message goes to your WhatsApp and you confirm it with them. FreshPick does not take payments.',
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

      <section className={styles.final}>
        <h2>Ready when you are.</h2>
        <div className={styles.actions}>
          <Link href="/join" className="fp26-action">
            Start your application <ArrowUpRight size={16} aria-hidden="true" />
          </Link>
          <Link href="/contact" className="fp26-textlink">
            Ask us a question
          </Link>
        </div>
      </section>
    </div>
  );
}
