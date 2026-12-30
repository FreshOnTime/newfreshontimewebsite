import Image from 'next/image';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import styles from './home.module.css';

const tiles = [
  { href: '/fresh', photo: 'fruit', kicker: 'This week', title: 'What’s fresh right now' },
  { href: '/live', photo: 'truck', kicker: 'On the road', title: 'Food trucks serving today' },
  { href: '/food-atlas', photo: 'mackerel', kicker: 'Food Atlas', title: 'The story behind each dish' },
  { href: '/ask-freshpick', photo: 'kitchen', kicker: 'Not sure?', title: 'Ask FreshPick for an idea' },
] as const;

/** Four ways to look around that are not a list of businesses. */
export default function HomeTiles() {
  return <section className={styles.tiles} aria-label="More ways to explore">
    {tiles.map(tile => <Link key={tile.href} href={tile.href} className={styles.tile}>
      <Image src={`/images/editorial/${tile.photo}.webp`} alt="" fill sizes="(max-width:760px) 100vw, 50vw" />
      <span className={styles.tileBar}>
        <span><small>{tile.kicker}</small><strong>{tile.title}</strong></span>
        <i><ArrowUpRight size={20} aria-hidden="true" /></i>
      </span>
    </Link>)}
  </section>;
}
