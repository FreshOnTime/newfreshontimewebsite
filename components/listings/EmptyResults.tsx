import type { ReactNode } from 'react';
import Link from 'next/link';
import CategoryArt from './CategoryArt';

export default function EmptyResults({ title, children, actions }: {
  title: string; children: ReactNode; actions: { label: string; href: string }[];
}) {
  return <section className="fpl-empty">
    <div className="fpl-empty-art"><CategoryArt category="other" layout={0} /></div>
    <h2>{title}</h2>
    <p>{children}</p>
    <nav aria-label="Suggestions">
      {actions.map((action, i) => <Link key={action.href + action.label} href={action.href} className={i ? 'fpl-button fpl-button-quiet' : 'fpl-button'}>{action.label}</Link>)}
    </nav>
  </section>;
}
