'use client';

import Link from 'next/link';
import { ArrowLeft, ArrowRight, ArrowUpRight } from 'lucide-react';
import { Children, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import styles from './home.module.css';

export type ShelfTab = { id: string; label: string; href: string; linkLabel: string };

/**
 * One heading and one set of tabs over several lists. Every list is in the page, so search
 * engines and visitors without scripting get all of them; the tabs only choose which one shows.
 */
export default function HomeShelf({ id, title, intro, tabs, layout, children }: {
  id: string; title: string; intro?: string; tabs: ShelfTab[]; layout: 'rail' | 'rows'; children: ReactNode;
}) {
  const [chosen, setChosen] = useState(0);
  const panels = useRef<HTMLDivElement>(null);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const prefix = useId();
  const current = tabs[chosen];

  function move(event: KeyboardEvent, index: number) {
    const next = { ArrowRight: index + 1, ArrowLeft: index - 1, Home: 0, End: tabs.length - 1 }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    const target = (next + tabs.length) % tabs.length;
    setChosen(target);
    buttons.current[target]?.focus();
  }
  function slide(direction: 1 | -1) {
    const rail = panels.current?.querySelector<HTMLElement>('[role="tabpanel"]:not([hidden]) .fpl-rail');
    const card = rail?.firstElementChild?.getBoundingClientRect().width;
    if (rail && card) rail.scrollBy({ left: direction * (card + 8) * 2, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }

  return <section className={styles.shelf} data-layout={layout} data-home-section={id} aria-labelledby={'home-' + id}>
    <div className={styles.shelfHead}>
      <h2 id={'home-' + id}>{title}</h2>
      {intro && <p className={styles.shelfIntro}>{intro}</p>}
      <div className={styles.shelfBar}>
        <div className={styles.tabs} role="tablist" aria-label={title}>
          {tabs.map((tab, index) => <button key={tab.id} ref={node => { buttons.current[index] = node; }} type="button" role="tab" id={`${prefix}-tab-${index}`}
            aria-selected={index === chosen} aria-controls={`${prefix}-panel-${index}`} tabIndex={index === chosen ? 0 : -1}
            onClick={() => setChosen(index)} onKeyDown={event => move(event, index)}>{tab.label}</button>)}
        </div>
        {layout === 'rail' && <div className={styles.arrows}>
          <button type="button" aria-label="Previous listings" onClick={() => slide(-1)}><ArrowLeft size={19} aria-hidden="true" /></button>
          <button type="button" aria-label="More listings" onClick={() => slide(1)}><ArrowRight size={19} aria-hidden="true" /></button>
        </div>}
      </div>
      <Link className={styles.shelfLink} href={current.href}>{current.linkLabel} <ArrowUpRight size={17} aria-hidden="true" /></Link>
    </div>
    <div ref={panels} className={styles.panels}>
      {Children.toArray(children).map((panel, index) => <div key={tabs[index].id} role="tabpanel" id={`${prefix}-panel-${index}`} aria-labelledby={`${prefix}-tab-${index}`} hidden={index !== chosen}>{panel}</div>)}
    </div>
  </section>;
}
