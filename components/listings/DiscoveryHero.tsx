import type { ReactNode } from 'react';
import Image from 'next/image';

/** The dark page header of a discovery page. The search form sits inside it. */
export default function DiscoveryHero({ eyebrow, title, description, photo, children }: {
  eyebrow?: string; title: string; description?: string; photo?: string; children?: ReactNode;
}) {
  return <header className="fpl-hero">
    <div className="fpl-hero-top">
      <div>
        {eyebrow && <p className="fpl-hero-eyebrow">{eyebrow}</p>}
        <h1>{title}</h1>
        {description && <p className="fpl-hero-description">{description}</p>}
      </div>
      {photo && <div className="fpl-hero-photo"><Image src={photo} alt="" fill sizes="(max-width:899px) 1px, 380px" /></div>}
    </div>
    {children}
  </header>;
}
