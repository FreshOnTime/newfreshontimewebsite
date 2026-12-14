'use client';

import { useState, type ReactNode } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, ArrowUpRight } from 'lucide-react';
import styles from './HomeCover.module.css';

// Existing editorial food illustrations, not photographs of named businesses.
const slides = [
  {
    label: 'Discover dining', href: '/eat-drink',
    photos: [
      { image: '/images/editorial/egg-hopper.webp', alt: 'Egg hopper with lunu miris and a glass of tea' },
      { image: '/images/editorial/kottu.webp', alt: 'Sri Lankan kottu with lime and curry gravy' },
      { image: '/images/editorial/tea.webp', alt: 'Sri Lankan tea' },
    ],
  },
  {
    label: 'Meet the makers', href: '/makers',
    photos: [
      { image: '/images/editorial/fish-buns.webp', alt: 'Golden Sri Lankan fish buns, one split open' },
      { image: '/images/editorial/sweet-plate.webp', alt: 'An assortment of traditional Sri Lankan sweets' },
      { image: '/images/editorial/fruit.webp', alt: 'Papaya, bananas, mangoes and rambutan' },
    ],
  },
  {
    label: 'Explore the Food Atlas', href: '/food-atlas',
    photos: [
      { image: '/images/editorial/pantry.webp', alt: 'Bowls of rice, lentils and fragrant spices' },
      { image: '/images/editorial/rice-and-curry.webp', alt: 'Rice, chicken curry, dhal, greens and sambol on a banana leaf' },
      { image: '/images/editorial/mackerel.webp', alt: 'Mackerel, an ingredient in Sri Lankan cooking' },
    ],
  },
];

export default function DiscoveryHeroCarousel({ children }: { children: ReactNode }) {
  const [index, setIndex] = useState(0);
  const slide = slides[index];
  const move = (delta: number) => setIndex(i => (i + delta + slides.length) % slides.length);

  return (
    <section className={styles.cover} aria-labelledby="home-headline">
      <div className={styles.copy}>{children}</div>
      <div className={styles.art}>
        <div className={styles.triptych} key={slide.href} data-hero-images>
          {slide.photos.map((photo, position) => (
            <div className={styles.panel} key={photo.image}>
              <Image src={photo.image} alt={photo.alt} fill
                priority={index === 0 && position === 1}
                loading={position === 1 && index === 0 ? undefined : 'eager'}
                sizes="(max-width: 760px) 40vw, (max-width: 1050px) 19vw, 23vw" />
            </div>
          ))}
        </div>
        <div className={styles.controls} role="group" aria-label="Featured food discoveries" aria-roledescription="carousel">
          <Link href={slide.href} aria-live="polite">
            {slide.label} <ArrowUpRight size={17} aria-hidden="true" />
          </Link>
          <span aria-live="polite">{String(index + 1).padStart(2, '0')} / {String(slides.length).padStart(2, '0')}</span>
          <button type="button" aria-label="Previous discovery" onClick={() => move(-1)}><ArrowLeft size={19} aria-hidden="true" /></button>
          <button type="button" aria-label="Next discovery" onClick={() => move(1)}><ArrowRight size={19} aria-hidden="true" /></button>
        </div>
      </div>
    </section>
  );
}
