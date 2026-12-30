import Image from 'next/image';
import type { CSSProperties } from 'react';
import styles from './home.module.css';

/** A photograph's file name stands between two words. No space goes before it, so the text still reads as one plain sentence. */
const line = ['FreshPick', 'is', 'an', 'independent', '*grocer', 'directory', 'of', 'local', 'food', '*hands-at-work', 'businesses', 'in', '*sri-lankan-fields', 'Sri', 'Lanka.'];
const steps = [
  ['Discover', 'Search by food or town to find local businesses.'],
  ['Contact', 'Message or call the business using the details it shares.'],
  ['Enjoy', 'Arrange your order or booking and pay the business directly.'],
] as const;

/** What FreshPick is. The words darken and the pictures open as the sentence is read. */
export default function HomeStatement({ titleId, title }: { titleId: string; title: string }) {
  return <section className={styles.statement} aria-labelledby={titleId}>
    <h2 id={titleId}><span>{title}</span></h2>
    <p className={styles.sentence}>
      {line.map((word, index) => <span key={word} style={{ '--i': index } as CSSProperties}>
        {word.startsWith('*')
          ? <span className={styles.inline}><Image src={`/images/editorial/${word.slice(1)}.webp`} alt="" width={380} height={188} sizes="190px" /></span>
          : <span className={styles.word}>{word}</span>}{line[index + 1]?.startsWith('*') ? '' : ' '}
      </span>)}
    </p>
    <p className={styles.explain}>Businesses manage their own profiles and handle orders, bookings and payments directly.</p>
    <ol className={styles.steps}>
      {steps.map(([heading, text]) => <li key={heading}><h3>{heading}</h3><p>{text}</p></li>)}
    </ol>
  </section>;
}
