'use client';

import Image from 'next/image';
import { useState } from 'react';

export type ClaimPhoto = { alt: string; src: string };

export default function ClaimGallery({ photos }: { photos: ClaimPhoto[] }) {
  const [selected, setSelected] = useState(0);
  const current = photos[selected] ?? photos[0];
  if (!current) return null;
  return <section className="fpl-claim-gallery" aria-label="Business photos">
    <div className="fpl-photo-frame" aria-live="polite">
      <Image unoptimized priority fill src={current.src} alt={current.alt} />
      <span>{selected + 1} / {photos.length}</span>
    </div>
    {photos.length > 1 && <div className="fpl-photo-options">
      {photos.map((photo, index) => <button type="button" key={index}
        aria-pressed={selected === index} aria-label={`Show photo ${index + 1}: ${photo.alt}`}
        onClick={() => setSelected(index)}>
        <Image unoptimized fill src={photo.src} alt="" />
      </button>)}
    </div>}
  </section>;
}
