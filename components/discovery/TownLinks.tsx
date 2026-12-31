import Link from 'next/link';
import type { TownPage } from '@/lib/townPages';
import { townDepartments } from '@/lib/townPages';

/** Links to town pages. `named` spells out the category when the row mixes several. */
export default function TownLinks({ title, towns, named, id }: { title: string; towns: readonly TownPage[]; named?: boolean; id: string }) {
  if (!towns.length) return null;
  return <section className="fp26-guide-section" aria-labelledby={id}>
    <div className="fpl-home-head"><h2 id={id}>{title}</h2></div>
    <nav className="fpl-chips" aria-labelledby={id}>
      {towns.map(town => <Link key={town.path} href={town.path} prefetch={false}>{named ? townDepartments[town.department].title + ' in ' + town.name : town.name} ({town.count})</Link>)}
    </nav>
  </section>;
}
