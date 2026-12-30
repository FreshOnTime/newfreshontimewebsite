import { pagePhotos } from '@/lib/pagePhotos';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowUpRight, CalendarDays, MapPin } from 'lucide-react';
import { getPageConfig } from '@/lib/sitePages';
import { getUpcomingEvents, contentPath, formatEventDate } from '@/lib/discoveryContent';
import { pageMetadata } from '@/lib/seo';
import styles from './experiences.module.css';

export const dynamic = 'force-dynamic';
export async function generateMetadata() {
  const c = await getPageConfig('experiences');
  return pageMetadata({ path: '/experiences', title: c.seoTitle, description: c.seoDescription });
}

const ideas = [
  ['Coffee tasting', 'Ask independent cafés about tasting sessions and locally roasted coffee.', '/eat-drink?type=cafe', 'cafe'],
  ['Farmers’ markets', 'Meet local growers and ask where they sell seasonal produce.', '/explore/farms', 'market-crates'],
  ['Dining discoveries', 'Find a table for two with our guide to choosing a restaurant.', '/stories/a-table-for-two', 'dining'],
  ['Catering & private occasions', 'Find a caterer for your next gathering.', '/explore/caterers', 'rice-and-curry'],
  ['Explore food culture', 'Get to know regional dishes and their origins.', '/food-atlas', 'mackerel'],
];

export default async function Experiences() {
  const events = await getUpcomingEvents().catch(error => {
    console.error('Food events unavailable', error);
    return null;
  });
  const c = await getPageConfig('experiences');
  return <div className={styles.page}>
    <header className={styles.hero}>
      <div>
        <p className={styles.label}>{c.eyebrow}</p>
        <h1>Food events &amp; experiences</h1>
        <p>Explore festivals, tastings, workshops and pop-ups across Sri Lanka.</p>
        <a href="#calendar" className={styles.button}><CalendarDays size={18}/> View calendar</a>
      </div>
      <Image src={pagePhotos.experiences} alt="A long table set for an outdoor dinner" width={1200} height={800} priority sizes="(max-width:760px) 100vw, 45vw"/>
    </header>
    <section id="calendar">
      <h2>Upcoming food events</h2>
      {events === null ? <div className={styles.notice}>
        <p>We couldn’t load the event calendar.</p>
        <Link href="/experiences" prefetch={false}>Refresh events</Link>
      </div> : events.length ? <div className={styles.calendar}>
        {events.map(e => <Link className={styles.card} key={e.slug} href={contentPath(e.kind,e.slug)}>
          <div>
            <p className={styles.label}>{e.category}</p>
            <h3>{e.title}</h3>
            {e.startsAt && <time dateTime={e.startsAt.toISOString()}><CalendarDays size={17}/>{formatEventDate(e.startsAt)}</time>}
            {e.location && <p className={styles.location}><MapPin size={17}/>{e.location}</p>}
            <p>{e.summary}</p>
            <span>Event details <ArrowUpRight size={16}/></span>
          </div>
        </Link>)}
      </div> : <div className={styles.notice}>
        <p>No upcoming events published yet.</p>
        <Link href="/contact?type=suggest&topic=food-event">Suggest an event</Link>
      </div>}
    </section>
    <section>
      <h2>Ideas for your next outing</h2>
      <p>These ideas have no scheduled dates. Confirm arrangements directly with businesses.</p>
      <div className={styles.grid}>
        <Link className={styles.card} href="/live">
          <Image src="/images/editorial/truck.webp" width={640} height={420} alt="Blue food truck"/>
          <div><p className={styles.label}>FreshPick Live</p><h3>Find mobile vendors serving today</h3>
          <p>Check the latest stops reported by vendors and confirm availability before travelling.</p><span>View stops <ArrowUpRight size={16}/></span></div>
        </Link>
        {ideas.map(([title,description,href,photo]) => <Link className={styles.card} key={href} href={href}>
          <Image src={`/images/editorial/${photo}.webp`} width={640} height={420} alt=""/>
          <div><h3>{title}</h3><p>{description}</p><span>Explore <ArrowUpRight size={16}/></span></div>
        </Link>)}
      </div>
    </section>
    <section className={styles.notice}>
      <div><h2>Host a food experience?</h2>
      <p>Send the event name, organiser, date, time, location, price and an official link for editorial review.</p></div>
      <Link className={styles.button} href="/contact?type=suggest&topic=food-event">Submit a food event <ArrowUpRight size={18}/></Link>
    </section>
  </div>;
}
