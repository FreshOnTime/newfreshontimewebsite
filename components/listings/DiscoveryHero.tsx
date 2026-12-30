import type { ReactNode } from 'react';
import Image from 'next/image';

/** The photo that opens a page, with the title on it. A search form or links sit inside it. */
export default function DiscoveryHero({ eyebrow, title, description, photo, alt = '', children }: {
  eyebrow?: ReactNode; title: string; description?: string; photo?: string; alt?: string; children?: ReactNode;
}) {
  return <header className="fpl-hero">
    <div className="fpl-hero-top">
      <div>
        {eyebrow && <p className="fpl-hero-eyebrow">{eyebrow}</p>}
        <h1>{title}</h1>
        {description && <p className="fpl-hero-description">{description}</p>}
      </div>
      {photo && <div className="fpl-hero-photo"><Image src={photo} alt={alt} fill preload sizes="(max-width:899px) 100vw, 74vw" /></div>}
    </div>
    {children}
  </header>;
}
