import Link from 'next/link';
import {ArrowUpRight} from 'lucide-react';
import {christmasTradition as t} from '@/lib/christmasTradition';
import {seasonalMedia} from '@/lib/seasonalMedia';
import {SeasonalPhoto} from './SeasonalPhoto';
export function ChristmasTraditionCard(){return <Link href={t.path} className="fp-christmas-tradition"><div className="fp-christmas-tradition-photo"><SeasonalPhoto media={seasonalMedia['christmas-cakes']} decorative sizes="(max-width:760px) 90vw, 34vw"/></div><div className="fp-christmas-tradition-copy"><p>FOOD TRADITIONS · CHRISTMAS</p><h2>{t.title}</h2><span>{t.summary}</span><span className="fp-christmas-tradition-action">Discover the tradition <ArrowUpRight size={17} aria-hidden="true"/></span></div></Link>}
