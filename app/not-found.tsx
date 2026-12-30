import Link from "next/link";
import { ArrowRight } from "lucide-react";

export default function NotFound() {
  return (
    <div className="fp26-shell fp-lost">
      <section aria-labelledby="not-found-title">
        <p className="fp26-label">404 · Page not found</p>
        <h1 id="not-found-title">A little off the food trail.</h1>
        <p className="fp26-deck">This page may have moved or is no longer available. There is still plenty to discover across Sri Lanka.</p>
        <div className="fp-lost-actions">
          <Link href="/discover" className="fp26-action">Discover food <ArrowRight size={16} aria-hidden="true" /></Link>
          <Link href="/" className="fp26-textlink">Back home</Link>
        </div>
      </section>
      <nav aria-label="Find your way" className="fp-lost-links">
        {([['/food-atlas','Food atlas'],['/eat-drink','Eat & drink'],['/makers','Food businesses'],['/stories','Food stories']] as const).map(([href,label]) => (
          <Link key={href} href={href}>{label}<ArrowRight size={18} aria-hidden="true" /></Link>
        ))}
      </nav>
    </div>
  );
}
