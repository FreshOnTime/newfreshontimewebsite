'use client';

import { useState, type ReactNode } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, ArrowUpRight } from 'lucide-react';
import styles from './HomeCover.module.css';

const slides = [
  { image: '/images/editorial/egg-hopper.webp', label: 'Discover dining', href: '/eat-drink', alt: 'Egg hopper with lunu miris and a glass of tea' },
  { image: '/images/editorial/fish-buns.webp', label: 'Meet the makers', href: '/makers', alt: 'Golden Sri Lankan fish buns, one split open' },
  { image: '/images/editorial/rice-and-curry.webp', label: 'Explore the Food Atlas', href: '/food-atlas', alt: 'Rice, chicken curry, dhal, greens and sambol on a banana leaf' },
];

export default function DiscoveryHeroCarousel({ children }: { children: ReactNode }) {
  const [index, setIndex] = useState(0);
  const slide = slides[index];
  const move = (delta: number) => setIndex(i => (i + delta + slides.length) % slides.length);

  return (
    <section className={styles.cover} aria-labelledby="home-headline">
      <div className={styles.art}>
        <Image src={slide.image} alt={slide.alt} fill priority={index === 0} sizes="(max-width: 720px) 100vw, 60vw" />
      </div>
      <div className={styles.copy}>{children}</div>
      <div className={styles.controls} role="group" aria-label="Featured food discoveries" aria-roledescription="carousel">
        <Link href={slide.href} aria-live="polite">
          {slide.label} <ArrowUpRight size={17} aria-hidden="true" />
        </Link>
        <span>{String(index + 1).padStart(2, '0')} / 0{slides.length}</span>
        <button type="button" aria-label="Previous discovery" onClick={() => move(-1)}><ArrowLeft size={19} /></button>
        <button type="button" aria-label="Next discovery" onClick={() => move(1)}><ArrowRight size={19} /></button>
      </div>
    </section>
  );
}
