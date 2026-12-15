import Link from 'next/link';
import {listLiveVendors} from '@/lib/liveVendorService';
import {liveLabels,liveDate} from '@/lib/liveVendor';
import {SectionHeading} from './Editorial';

export async function LiveShelf({title,intro}:{title:string;intro?:string}) {
  const vendors = await listLiveVendors().catch(error => {
    console.error('Live shelf unavailable', error);
    return null;
  });
  if (!vendors?.length) return null;
  return <section className="fp-home-panel fp26-guide-section" data-home-section="live">
    <SectionHeading title={title} href="/live" label="FreshPick Live"/>
    <p className="fp26-meta mb-3">{intro || 'Latest stops reported by food trucks, coffee carts and pop-ups.'}</p>
    <div className="fp-atlas-grid">
      {vendors.slice(0,3).map(v => <Link className="fp-atlas-card" href="/live" key={v.handle}>
        <p className="fp26-label">{liveLabels[v.kind]} · Last reported stop</p>
        <h3>{v.name}</h3>
        <p>{v.location}, {v.area}</p>
        <p>Reported until {liveDate(v.servingUntil)}</p>
      </Link>)}
    </div>
  </section>;
}
