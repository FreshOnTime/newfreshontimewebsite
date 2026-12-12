'use client';

import {useEffect,useRef} from 'react';
import {trackAcquisition} from '@/lib/acquisitionAnalytics';
import Link from 'next/link';
import { ArrowUpRight, Check, MapPinned } from 'lucide-react';
import { breakfastProgress, breakfastStopHref, breakfastStops, breakfastTrailPath, breakfastTrailTitle } from '@/lib/breakfastTrail';
import { usePassport } from './FoodPassport';
import styles from './HomeCover.module.css';

export default function TrailSpotlight() {
  const { entries, ready } = usePassport();
  const reported=useRef(false);
  useEffect(()=>{
    if(!ready||reported.current||!entries.some(e=>Date.now()-Date.parse(e.date)>=86400000))return;
    reported.current=true;
    trackAcquisition('passport_return');
  },[entries,ready]);
  const count = breakfastProgress(entries);
  const tried = (id: string) => entries.some(entry => entry.href === breakfastStopHref(id));
  const next = breakfastStops.find(stop => !tried(stop.id));
  const continuing = ready && count > 0 && next;

  return (
    <section className={styles.trail} aria-labelledby="trail-title">
      <div>
        <Link href="/food-passport" className={styles.passport}>
          <MapPinned size={18} aria-hidden="true"/> My Food Passport
          {ready && <span> · {count} of {breakfastStops.length} tried</span>}
        </Link>
        <h2 id="trail-title">{breakfastTrailTitle}</h2>
        <p>{continuing ? 'Next up at ' + next.name + ' • ' + next.dish :
          ready && !next ? 'You’ve tried every stop! Share the trail with a friend.' :
          'Hoppers, brunch and coffee in Colombo 7. Try one stop or make a morning of it.'}</p>
      </div>
      <div>
        <ol aria-label="Breakfast trail stops">
          {breakfastStops.map((stop, index) => (
            <li key={stop.id}>
              <Link href={breakfastStopHref(stop.id)} className={styles.stop}
                aria-label={stop.name + (tried(stop.id) ? ', tried' : '')}
                data-tried={tried(stop.id)}>
                {tried(stop.id) ? <Check aria-hidden="true" size={18}/> : index + 1}
              </Link>
            </li>
          ))}
        </ol>
        <Link className={styles.start} href={continuing ? breakfastStopHref(next.id) : breakfastTrailPath}>
          {continuing ? 'Continue trail' : ready && !next ? 'Revisit trail' : 'Start trail'}
          <ArrowUpRight size={18} aria-hidden="true"/>
        </Link>
      </div>
    </section>
  );
}
