import { collectionJsonLd } from '@/lib/searchDiscovery';
import { serializeJsonLd } from '@/lib/seo';
import { discoveryPaths } from './discoveryPaths';
import DiscoveryHeroCarousel from './DiscoveryHeroCarousel';
import ExploreSearch from './ExploreSearch';
import styles from './HomeCover.module.css';

type CoverProps = { pathsEnabled: boolean; children: React.ReactNode; title: string; eyebrow: string; description: string };

export default function HomeCover({ pathsEnabled, children, title, eyebrow, description }: CoverProps) {
  return (
    <>
      {pathsEnabled && <script type="application/ld+json" dangerouslySetInnerHTML={{
        __html: serializeJsonLd(collectionJsonLd('/', title, description,
          discoveryPaths.map(({title: name, href: path}) => ({ name, path })))),
      }} />}
      <DiscoveryHeroCarousel>
        <p className={styles.kicker}>{eyebrow}</p>
        <h1 id="home-headline">
          {title === 'What are you craving today?' ? <>What are you <br /><em>craving today?</em></> : title}
        </h1>
        <p className={styles.deck}>{description}</p>
        <ExploreSearch />
        {children}
      </DiscoveryHeroCarousel>
    </>
  );
}
