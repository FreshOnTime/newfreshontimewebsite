'use client';
import {useState} from 'react';
import Image from 'next/image';
import type {SeasonalMedia} from '@/lib/seasonalMedia';
export function SeasonalPhoto({media,sizes,decorative=false,priority=false}:{media:SeasonalMedia;sizes:string;decorative?:boolean;priority?:boolean}){
 const [failed,setFailed]=useState<string|null>(null);
 return failed===media.src?<div className="fp-seasonal-photo-fallback" role={decorative?undefined:'img'} aria-label={decorative?undefined:'Editorial photograph unavailable'} aria-hidden={decorative||undefined}><span>FreshPick</span><small>THE FESTIVE EDIT</small></div>:<Image src={media.src} alt={decorative?'':media.alt} fill sizes={sizes} priority={priority} className="fp-seasonal-image" style={{objectPosition:media.position}} onError={()=>setFailed(media.src)}/>;
}
