'use client';

import Image from 'next/image';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { useEffect, useRef, useState, type FocusEvent } from 'react';
import styles from './home.module.css';

const day = [
  { minutes: 7 * 60, photo: 'fish-buns', alt: 'Triangular fish buns on a baking tray, one broken open', title: 'Fish buns, still warm.', text: 'Start at the bakery, before the tray empties.', href: '/explore/bakeries', link: 'Find a bakery' },
  { minutes: 10 * 60, photo: 'tea', alt: 'A glass of milk tea with two biscuits on a green tiled counter', title: 'Tea, then two biscuits.', text: 'A plain cup, a flat white, or whatever the café does best.', href: '/explore/coffee-cafes', link: 'Find a coffee shop' },
  { minutes: 13 * 60, photo: 'rice-and-curry', alt: 'Rice and curry with sambol, greens and papadam on a banana leaf', title: 'Rice and curry, properly.', text: 'The plate the whole morning was leading up to.', href: '/eat-drink', link: 'Find somewhere to eat' },
  { minutes: 16 * 60, photo: 'sweet-plate', alt: 'A plate of kokis, kalu dodol and kavum', title: 'Something sweet at four.', text: 'Kokis, kalu dodol, kavum. Read where each one comes from.', href: '/food-atlas', link: 'Open the Food Atlas' },
  { minutes: 21 * 60, photo: 'kottu', alt: 'A plate of kottu with curry sauce and lime', title: 'Kottu, to finish.', text: 'You usually hear it before you see it.', href: '/discover', link: 'Search by town' },
] as const;
const last = day.length - 1;
/** The share of each step where the page holds still so the photograph can be looked at. */
const hold = 0.42;
const clamp = (value: number) => Math.min(1, Math.max(0, value));
const ease = (value: number) => value * value * (3 - 2 * value);
const label = (minutes: number) => `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;

/** Where each wheel of the clock stands. A wheel turns only while the one to its right passes its last digit. */
function wheels(minutes: number) {
  const tens = (minutes % 60) / 10;
  const carry = clamp(tens - 5);
  const hour = Math.floor(minutes / 60);
  const units = hour % 10 + carry;
  return [Math.floor(hour / 10) + clamp(units - 9), units, tens];
}

/**
 * A day of eating, told by scrolling: the clock turns and each photograph draws up over the last.
 * Without scripting, or with reduced motion, the same five stops are a plain stack of pictures.
 */
export default function DayStory() {
  const root = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);

  useEffect(() => {
    const section = root.current, frame = stage.current;
    if (!section || !frame) return;
    const stops = [...frame.querySelectorAll<HTMLElement>('[data-stop]')];
    const reels = [...frame.querySelectorAll<HTMLElement>('[data-reel]')];
    let queued = 0;
    function draw() {
      queued = 0;
      if (!section || !frame) return;
      const distance = section.offsetHeight - frame.offsetHeight;
      const moved = distance > 0 ? clamp((parseFloat(getComputedStyle(frame).top || '0') - section.getBoundingClientRect().top) / distance) : 0;
      const position = Math.min(moved * (last + hold), last);
      const step = Math.min(Math.floor(position), last - 1);
      const turn = ease(clamp((position - step - hold) / (1 - hold)));
      stops.forEach((stop, index) => {
        stop.style.setProperty('--open', String(index === 0 ? 1 : clamp(step + turn - index + 1)));
        stop.style.setProperty('--left', String(clamp(step + turn - index)));
      });
      const turned = wheels(day[step].minutes + (day[step + 1].minutes - day[step].minutes) * turn);
      reels.forEach((reel, index) => reel.style.setProperty('--turn', String(turned[index])));
      setActive(Math.round(step + turn));
    }
    const queue = () => { queued ||= requestAnimationFrame(draw); };
    draw();
    window.addEventListener('scroll', queue, { passive: true });
    window.addEventListener('resize', queue);
    return () => { cancelAnimationFrame(queued); window.removeEventListener('scroll', queue); window.removeEventListener('resize', queue); };
  }, []);

  function goTo(index: number) {
    const section = root.current, frame = stage.current;
    if (!section || !frame) return;
    const distance = section.offsetHeight - frame.offsetHeight;
    if (distance <= 0) return;
    const top = parseFloat(getComputedStyle(frame).top || '0');
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: window.scrollY + section.getBoundingClientRect().top - top + distance * (index + hold / 3) / (last + hold), behavior: still ? 'auto' : 'smooth' });
  }
  /** Keyboard users reach a link that is still under a later photograph, so bring its stop into view. */
  function reveal(event: FocusEvent<HTMLElement>, index: number) {
    if (index !== active && event.target.matches(':focus-visible')) goTo(index);
  }

  return <section ref={root} className={styles.day} aria-labelledby="home-day">
    <div ref={stage} className={styles.stage}>
      <div className={styles.dayHead}>
        <h2 id="home-day"><span>A day of eating in Sri Lanka</span></h2>
        <p className={styles.clock} aria-hidden="true">
          <span className={styles.reel}><span data-reel>{[0, 1, 2].map(digit => <i key={digit}>{digit}</i>)}</span></span>
          <span className={styles.reel}><span data-reel>{[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((digit, index) => <i key={index}>{digit}</i>)}</span></span>
          <b>:</b>
          <span className={styles.reel}><span data-reel>{[0, 1, 2, 3, 4, 5, 0].map((digit, index) => <i key={index}>{digit}</i>)}</span></span>
          <span className={styles.reel}><span><i>0</i></span></span>
        </p>
      </div>
      <ol className={styles.stops}>
        {day.map((stop, index) => <li key={stop.photo} data-stop className={styles.stop} onFocus={event => reveal(event, index)}>
          <div className={styles.stopPhoto}><Image src={`/images/editorial/${stop.photo}.webp`} alt={stop.alt} fill sizes="100vw" /></div>
          <div className={styles.stopCopy}>
            <p className={styles.stopTime}>{label(stop.minutes)}</p>
            <h3>{stop.title}</h3>
            <p>{stop.text}</p>
            <Link href={stop.href}>{stop.link} <ArrowUpRight size={17} aria-hidden="true" /></Link>
          </div>
        </li>)}
      </ol>
      <div className={styles.marks} role="group" aria-label="Times of day">
        {day.map((stop, index) => <button key={stop.photo} type="button" aria-current={index === active ? 'step' : undefined} aria-label={`${label(stop.minutes)}: ${stop.title}`} onClick={() => goTo(index)}>{label(stop.minutes)}</button>)}
      </div>
      <p className={styles.note}>Illustrative images</p>
    </div>
  </section>;
}
