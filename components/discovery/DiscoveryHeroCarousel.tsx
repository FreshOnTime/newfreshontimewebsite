'use client';
import {useState,type ReactNode} from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {ArrowLeft,ArrowRight,ArrowUpRight} from 'lucide-react';
import styles from './HomeCover.module.css';

// Existing editorial food illustrations, not photographs of named businesses.
const slides=[
 {label:'Discover dining',href:'/eat-drink',image:'/images/editorial/kottu.webp',alt:'Sri Lankan kottu with lime and curry gravy'},
 {label:'Meet the makers',href:'/makers',image:'/images/editorial/fish-buns.webp',alt:'Golden Sri Lankan fish buns, one split open'},
 {label:'Explore the Food Atlas',href:'/food-atlas',image:'/images/editorial/rice-and-curry.webp',alt:'Rice, chicken curry, dhal, greens and sambol on a banana leaf'},
] as const;
export default function DiscoveryHeroCarousel({children}:{children:ReactNode}){
 const [index,setIndex]=useState(0);
 const slide=slides[index];
 const move=(delta:number)=>setIndex(i=>(i+delta+slides.length)%slides.length);
 return <section className={styles.cover+' fp-premium-hero'} aria-labelledby="home-headline">
  <div className={styles.copy}>{children}</div>
  <div className={styles.art}>
   <div className={styles.panel} key={slide.href} data-hero-images>
    <Image src={slide.image} alt={slide.alt} fill priority={index===0} sizes="(max-width:760px) 100vw, (max-width:1280px) 95vw, 1200px"/>
   </div>
   <div className={styles.controls} role="group" aria-label="Featured food discoveries" aria-roledescription="carousel">
    <Link href={slide.href} aria-live="polite">{slide.label}<ArrowUpRight size={17} aria-hidden="true"/></Link>
    <span aria-live="polite">{String(index+1).padStart(2,'0')} / {String(slides.length).padStart(2,'0')}</span>
    <button type="button" aria-label="Previous discovery" onClick={()=>move(-1)}><ArrowLeft size={19} aria-hidden="true"/></button>
    <button type="button" aria-label="Next discovery" onClick={()=>move(1)}><ArrowRight size={19} aria-hidden="true"/></button>
   </div>
  </div>
 </section>;
}
