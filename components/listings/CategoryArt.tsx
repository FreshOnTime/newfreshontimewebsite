import type { ReactNode } from 'react';
import type { ArtCategory, ListingArt } from '@/lib/listingArt';

/* Original FreshPick line illustrations, drawn around (0,0) in a box about 130 units wide. */
const drawings: Record<ArtCategory, ReactNode> = {
  coffee: <>
    <path d="M-38-6H30V16a34 34 0 0 1-68 0Z" />
    <path d="M30 2h6a12 12 0 0 1 0 24h-9M-56 58H48" />
    <path d="M-20-18c-8-10 8-15 0-28M-4-18c-8-10 8-15 0-28M12-18c-8-10 8-15 0-28" />
    <ellipse cx="60" cy="-30" rx="9" ry="13" transform="rotate(32 60 -30)" />
    <path d="M55-41c0 9 10 13 10 22" />
  </>,
  bakery: <>
    <path d="M-62 34V4c0-28 28-42 62-42S62-24 62 4v30a6 6 0 0 1-6 6H-56a6 6 0 0 1-6-6Z" />
    <path d="m-34-28 12 24M-6-35l13 27M24-31l11 23M-62 18H62" />
    <path d="M66-44c-4 14-4 30 0 44M66-34l-10-8M66-34l10-8M66-20l-10-8M66-20l10-8" />
  </>,
  cake: <>
    <path d="M-52 44V10a6 6 0 0 1 6-6h92a6 6 0 0 1 6 6v34M-66 46H66" />
    <path d="M-52 20c9 12 17 12 26 0 9 12 17 12 26 0 9 12 17 12 26 0 9 12 17 12 26 0" />
    <path d="M-34 4v-24a5 5 0 0 1 5-5h58a5 5 0 0 1 5 5V4M0-25v-18" />
    <path d="M0-61c-7 8-7 14 0 14s7-6 0-14Z" />
  </>,
  restaurant: <>
    <circle cx="0" cy="4" r="44" /><circle cx="0" cy="4" r="28" />
    <path d="M-72-42v26a10 10 0 0 0 20 0v-26M-62-42V52M70 52V-42c-10 6-16 20-16 34 0 10 4 16 16 16" />
  </>,
  grocery: <>
    <path d="M-56 0H56L42 48a8 8 0 0 1-8 6h-68a8 8 0 0 1-8-6ZM-66 0H66" />
    <path d="M-30 0C-24-32 24-32 30 0M-24 14l4 26M0 14v26M24 14l-4 26" />
    <path d="M-44-4c-12-18-4-34 14-40 4 18-2 32-14 40ZM44-4a17 17 0 1 0-4-4" />
    <path d="M40-38c2-8 8-10 14-10" />
  </>,
  catering: <>
    <rect x="-66" y="-34" width="120" height="76" rx="18" /><path d="M54-8h12a12 12 0 0 1 0 24H54" />
    <path d="M-50 24V-4l36-14v42ZM-50-4l36 0" /><circle cx="-34" cy="12" r="4" />
    <circle cx="10" cy="-12" r="8" /><circle cx="26" cy="-12" r="8" /><circle cx="18" cy="2" r="8" /><circle cx="34" cy="2" r="8" /><circle cx="26" cy="16" r="8" />
  </>,
  juice: <>
    <path d="m-36-24 10 76a6 6 0 0 0 6 5h40a6 6 0 0 0 6-5l10-76ZM-31 6c14-8 28 8 62 0" />
    <path d="m4 6 20-62h18" /><circle cx="-40" cy="-30" r="22" />
    <path d="M-40-52v44M-62-30h44M-56-46l32 32M-24-46l-32 32" />
  </>,
  dessert: <>
    <path d="M-28 4 0 62 28 4M-18 24l28-18M-9 43l28-22" />
    <path d="M-32 4c-4-18 10-30 24-26 0-20 30-24 36-4 12 4 12 24 2 30Z" />
    <circle cx="6" cy="-50" r="7" /><path d="M9-57c4-6 9-7 14-6" />
  </>,
  pantry: <>
    <path d="M-30-32h60M-36-20c0-8 6-12 12-12h48c6 0 12 4 12 12v64a10 10 0 0 1-10 10h-52a10 10 0 0 1-10-10Z" />
    <rect x="-32" y="-46" width="64" height="14" rx="4" /><rect x="-24" y="-2" width="48" height="30" rx="4" /><path d="M-12 13h24" />
    <path d="M46 54 66 8" /><ellipse cx="68" cy="-2" rx="9" ry="12" transform="rotate(24 68 -2)" />
  </>,
  tea: <>
    <path d="M-34-12h60c10 36-4 60-30 60s-40-24-30-60ZM-22-12c0-18 36-18 36 0M-4-30v-8" />
    <path d="M26 0c26-10 30 26-2 30M-36 2c-16-2-12-18-28-24" />
    <path d="M46-20c0-20 14-30 30-30 0 20-10 30-30 30Zm0 0 16-16" />
  </>,
  truck: <>
    <path d="M-68 36V-30a6 6 0 0 1 6-6H22v72ZM22-12h26l20 24v24H22M-68 36h6M-30 36h62" />
    <circle cx="-46" cy="38" r="12" /><circle cx="48" cy="38" r="12" />
    <path d="M-58-20h66v22h-66ZM-60 2c6 10 16 10 22 0 6 10 16 10 22 0 6 10 16 10 26 0M34-12v20h26" />
  </>,
  other: <>
    <path d="M-54-4v54h108V-4M-66 50H66M-62-4l10-34h104L62-4" />
    <path d="M-62-4c0 16 31 16 31 0 0 16 31 16 31 0 0 16 31 16 31 0 0 16 31 16 31 0M-36 50V20h28v30M10 22h28v18H10Z" />
  </>,
};

export const artWords: Record<ArtCategory, string> = {
  coffee: 'Coffee', bakery: 'Bakery', cake: 'Cakes', restaurant: 'Dining', grocery: 'Fresh food', catering: 'Catering',
  juice: 'Juice', dessert: 'Sweet things', pantry: 'Pantry', tea: 'Tea', truck: 'Street food', other: 'Local food',
};

const layouts = [
  { at: 'translate(200 122)', ring: { cx: 200, cy: 125 } },
  { at: 'translate(232 118) rotate(-6)', ring: { cx: 330, cy: 40 } },
  { at: 'translate(172 118) rotate(5)', ring: { cx: 62, cy: 214 } },
];

export default function CategoryArt({ category, layout }: Pick<ListingArt, 'category' | 'layout'>) {
  const { at, ring } = layouts[layout];
  return <svg className="fpl-art" viewBox="0 0 400 250" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
    <g className="fpl-art-rings">{[62, 104, 150, 200].map(r => <circle key={r} cx={ring.cx} cy={ring.cy} r={r} />)}</g>
    <g className="fpl-art-lines" transform={at}>{drawings[category]}</g>
  </svg>;
}
