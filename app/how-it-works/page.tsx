import Link from 'next/link';
import { ArrowDown, ArrowRight, ArrowUpRight, Bookmark, CheckCircle2, Compass, MessageCircle, Search, Store, FileText, Globe2 } from 'lucide-react';
import {pageMetadata,breadcrumbJsonLd,serializeJsonLd} from '@/lib/seo';

export const metadata=pageMetadata({title:'How FreshPick works',description:'Learn how to discover Sri Lankan food, save your favourite places and contact businesses directly, or create a public business profile.',path:'/how-it-works'});

const answers = [
 ['Is FreshPick a grocery delivery service?', 'No. FreshPick is an independent food discovery and publishing platform for Sri Lanka. Browse food businesses, dishes, products and guides, then contact the business directly. FreshPick does not sell groceries, take orders or deliver food.', '/about', 'About FreshPick'],
 ['Where is FreshPick available?', 'Sri Lanka is the first active market. Coverage varies by town and category as new businesses and editorial references are added. Other countries are not yet active directories.', '/countries', 'Current country coverage'],
 ['What can I discover on FreshPick?', 'Restaurants, cafés, food makers, products, local dishes, food traditions, guides and experiences across Sri Lanka.', '/discover', 'Explore food and businesses'],
 ['Can I order food or book a table through FreshPick?', 'FreshPick is a discovery platform. Confirm prices, availability, reservations, payments and fulfilment directly with the business.', '/eat-drink', 'Explore dining profiles'],
 ['How do I find a mobile food vendor?', 'FreshPick Live displays time-limited, business-reported serving stops. Check the published information and confirm availability with the vendor before travelling.', '/live', 'Explore FreshPick Live'],
 ['How can I list my food business?', 'Submit your business details for review. Approved businesses can publish their profiles, offerings and stories, and share their own contact channels.', '/join', 'Start a business page'],
 ['Are independent profiles owner-managed?', 'Not necessarily. Independent listings are distinguished from owner-managed profiles. You can suggest corrections or contact FreshPick about managing your own business page.', '/contact', 'Contact FreshPick'],
] as const;

const journeys = [
  {
    id: 'food-lovers', number: '01', label: 'For food lovers', title: 'Find your next favourite.',
    description: 'From a neighbourhood bakery to a new restaurant, discover food worth exploring.',
    icon: Compass, href: '/discover', action: 'Start exploring',
    steps: [
      {title: 'Discover', description: 'Search for food makers, products and places by name or area.', icon: Search},
      {title: 'Choose', description: 'Explore menus, product details, business profiles and stories. Save the discoveries you want to revisit.', icon: Bookmark},
      {title: 'Connect', description: 'Contact the business directly to confirm availability, prices, reservations and collection or delivery.', icon: MessageCircle},
    ],
  },
  {
    id: 'businesses', number: '02', label: 'For food businesses', title: 'Let people discover you.',
    description: 'Give your food business a home on FreshPick and connect with people looking for what you make.',
    icon: Store, href: '/for-businesses', action: 'See business options',
    steps: [
      {title: 'Introduce yourself', description: 'Choose your business type and submit your business details.', icon: FileText},
      {title: 'Get reviewed', description: 'FreshPick reviews your information before publication.', icon: CheckCircle2},
      {title: 'Share your page', description: 'Once approved, publish your offerings and stories and connect customers to your own channels.', icon: Globe2},
    ],
  },
] as const;

const primary = 'inline-flex min-h-12 w-fit items-center justify-center gap-2 rounded-full bg-[var(--fp-action-light,#A9DB76)] px-6 py-3 text-sm font-semibold text-[var(--fp-ink-action,#202E28)] transition-colors hover:bg-[var(--fp-action-hover,#97CE62)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--fp-action-light,#A9DB76)]';
const secondary = 'inline-flex min-h-12 w-fit items-center justify-center gap-2 rounded-full border border-white/25 px-6 py-3 text-sm font-semibold text-white transition-colors hover:border-[var(--fp-action-light,#A9DB76)] hover:text-[var(--fp-action-light,#A9DB76)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--fp-action-light,#A9DB76)]';
const kicker = 'text-xs font-semibold uppercase tracking-[0.16em] text-[var(--fp-action-light,#A9DB76)]';

export default function HowItWorks(){
  return (
    <div className="fp26-shell pb-12 pt-5 md:pt-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{__html:serializeJsonLd(breadcrumbJsonLd([{name:'Home',path:'/'},{name:'How it works',path:'/how-it-works'}]))}}/>
      <nav aria-label="Breadcrumb" className="mb-5 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
        <Link href="/" className="underline-offset-4 hover:underline">Home</Link><span aria-hidden="true">/</span><span aria-current="page">How it works</span>
      </nav>
      <header className="overflow-hidden rounded-[1.5rem] bg-[var(--fp-charcoal,#191c19)] p-6 text-[var(--fp-on-charcoal,#f5f8f0)] sm:p-10 lg:p-14">
        <div className="grid items-end gap-10 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,0.7fr)]">
          <div>
            <p className={kicker}>The FreshPick guide</p>
            <h1 className="mt-5 font-heading text-4xl font-semibold leading-[1.05] tracking-[-0.045em] sm:text-6xl lg:text-7xl">Discover. Choose.<br/><span className="text-[var(--fp-action-light,#A9DB76)]">Connect.</span></h1>
            <p className="mt-6 max-w-xl text-base leading-7 text-[var(--fp-on-charcoal-muted,#c7d3c2)] sm:text-lg">Discover Sri Lanka’s food culture and independent businesses, then connect directly with the people behind your next favourite find.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link className={primary} href="/discover">Explore FreshPick <ArrowRight size={17} aria-hidden="true"/></Link>
              <Link className={secondary} href="/join">List your business <ArrowUpRight size={17} aria-hidden="true"/></Link>
            </div>
          </div>
          <nav aria-label="Choose your journey" className="grid gap-3">
            {journeys.map(({id,label,number,icon:Icon})=>(
              <a key={id} href={'#'+id} className="group flex min-h-20 items-center gap-4 rounded-2xl border border-white/15 bg-[var(--fp-charcoal-raised,#242a24)] p-4 transition-colors hover:border-[var(--fp-action-light,#A9DB76)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--fp-action-light,#A9DB76)]">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-[var(--fp-action-light,#A9DB76)] text-[var(--fp-ink-action,#202E28)]"><Icon size={22} aria-hidden="true"/></span>
                <span className="min-w-0 flex-1"><span className="block text-xs text-[var(--fp-on-charcoal-muted,#c7d3c2)]">Journey {number}</span><span className="mt-1 block font-semibold">{label}</span></span>
                <ArrowDown size={18} aria-hidden="true" className="shrink-0 text-[var(--fp-action-light,#A9DB76)]"/>
              </a>
            ))}
          </nav>
        </div>
        <p className="mt-9 flex flex-wrap items-center gap-2 border-t border-white/15 pt-5 text-sm text-[var(--fp-on-charcoal-muted,#c7d3c2)]"><CheckCircle2 size={18} aria-hidden="true" className="shrink-0 text-[var(--fp-action-light,#A9DB76)]"/> Discovery first. Prices, orders and fulfilment are arranged directly with each business.</p>
      </header>

      <div className="mt-10 grid gap-7 md:mt-14">
        {journeys.map(({id,number,label,title,description,steps,href,action},index)=>(
          <section id={id} key={id} aria-labelledby={id+'-heading'} className="scroll-mt-28 rounded-[1.5rem] border border-[var(--fp-neutral-border,#dce3d7)] bg-[var(--fp-neutral-surface,#ffffff)] p-5 text-[var(--fp-ink-action,#202E28)] sm:p-8 lg:p-10">
            <div className="flex flex-wrap items-end justify-between gap-5">
              <div className="max-w-2xl">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#43613a]">{number} / {label}</p>
                <h2 id={id+'-heading'} className="mt-3 font-heading text-3xl font-semibold leading-tight tracking-tight sm:text-5xl">{title}</h2>
                <p className="mt-3 text-sm leading-7 text-[#52634f] sm:text-base">{description}</p>
              </div>
              <Link href={href} className={primary}>{action} <ArrowRight size={17} aria-hidden="true"/></Link>
            </div>
            <ol className="mt-8 grid gap-3 md:grid-cols-3">
              {steps.map(({title,description,icon:Icon},i)=>(
                <li key={title} className={`min-w-0 rounded-2xl p-5 sm:p-6 ${index===0?'bg-[var(--fp-neutral-canvas,#f4f6f0)]':'bg-[var(--fp-charcoal,#191c19)] text-[var(--fp-on-charcoal,#f5f8f0)]'}`}>
                  <div className="flex items-center justify-between gap-3">
                    <span className="flex size-12 items-center justify-center rounded-xl bg-[var(--fp-action-light,#A9DB76)] text-[var(--fp-ink-action,#202E28)]"><Icon size={23} strokeWidth={1.75} aria-hidden="true"/></span>
                    <span aria-hidden="true" className={`text-xs font-semibold tabular-nums ${index===0?'text-[#52634f]':'text-[var(--fp-on-charcoal-muted,#c7d3c2)]'}`}>0{i+1} / 03</span>
                  </div>
                  <h3 className="mt-6 text-xl font-semibold tracking-tight">{title}</h3>
                  <p className={`mt-2 text-sm leading-6 ${index===0?'text-[#52634f]':'text-[var(--fp-on-charcoal-muted,#c7d3c2)]'}`}>{description}</p>
                </li>
              ))}
            </ol>
          </section>
        ))}
      </div>

      <section aria-labelledby="freshpick-answers" className="mt-12 rounded-[1.5rem] bg-[var(--fp-charcoal,#191c19)] p-6 text-[var(--fp-on-charcoal,#f5f8f0)] sm:p-10 lg:p-12">
        <p className={kicker}>Good to know</p>
        <h2 id="freshpick-answers" className="mt-3 font-heading text-3xl font-semibold tracking-tight sm:text-5xl">Questions about FreshPick.</h2>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-[var(--fp-on-charcoal-muted,#c7d3c2)]">Understand how discovery, business listings and direct enquiries work.</p>
        <div className="mt-7 grid gap-3 md:grid-cols-2">
          {answers.map(([question,answer,href,label])=>(
            <article key={question} className="rounded-2xl border border-white/15 bg-[var(--fp-charcoal-raised,#242a24)] p-5 sm:p-6">
              <h3 className="text-lg font-semibold leading-snug">{question}</h3>
              <p className="mt-3 text-sm leading-6 text-[var(--fp-on-charcoal-muted,#c7d3c2)]">{answer}</p>
              <Link className="mt-3 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-[var(--fp-action-light,#A9DB76)] underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--fp-action-light,#A9DB76)]" href={href}>{label}<ArrowUpRight size={15} aria-hidden="true"/></Link>
            </article>
          ))}
        </div>
      </section>
      <section aria-labelledby="next-step" className="mt-7 flex flex-wrap items-center justify-between gap-6 rounded-[1.5rem] bg-[var(--fp-mint,#e8f4df)] p-6 text-[var(--fp-ink-action,#202E28)] sm:p-10">
        <div><p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#43613a]">Your next step</p><h2 id="next-step" className="mt-3 font-heading text-3xl font-semibold tracking-tight sm:text-4xl">Good food is closer than you think.</h2><p className="mt-3 text-sm leading-6 text-[#52634f]">Explore the directory or get help from the FreshPick team.</p></div>
        <div className="flex flex-wrap items-center gap-3"><Link href="/discover" className="inline-flex min-h-12 items-center gap-2 rounded-full bg-[var(--fp-charcoal,#191c19)] px-6 py-3 text-sm font-semibold text-[var(--fp-action-light,#A9DB76)] hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#43613a]">Explore now <ArrowRight size={17} aria-hidden="true"/></Link><Link href="/help" className="inline-flex min-h-12 items-center px-3 text-sm font-semibold underline underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#43613a]">Get help</Link></div>
      </section>
    </div>
  );
}
