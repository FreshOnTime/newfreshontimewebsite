import Link from 'next/link';
import { ArrowLeft, ArrowRight } from 'lucide-react';

/** First, last and the pages around the current one. */
export function pageWindow(page: number, pages: number): (number | 'gap')[] {
  const shown = [...new Set([1, page - 1, page, page + 1, pages])].filter(n => n >= 1 && n <= pages).sort((a, b) => a - b);
  return shown.flatMap((n, i) => i && n - shown[i - 1] > 1 ? ['gap' as const, n] : [n]);
}

export default function Pagination({ page, pages, more, href }: { page: number; pages: number; more: boolean; href: (page: number) => string }) {
  if (page <= 1 && !more) return null;
  return <nav className="fpl-pagination" aria-label="Result pages">
    {page > 1 && <Link href={href(page - 1)} rel="prev"><ArrowLeft size={16} aria-hidden="true" />Previous</Link>}
    {pages > 1 && page <= pages
      ? pageWindow(page, pages).map((n, i) => n === 'gap'
        ? <span key={'gap' + i} className="fpl-pagination-gap" aria-hidden="true">…</span>
        : n === page
          ? <span key={n} aria-current="page"><span className="sr-only">Page </span>{n}<span className="sr-only"> of {pages}</span></span>
          : <Link key={n} href={href(n)} data-page-number aria-label={'Page ' + n}>{n}</Link>)
      : <span aria-current="page">Page {page}</span>}
    {more && <Link href={href(page + 1)} rel="next">Next<ArrowRight size={16} aria-hidden="true" /></Link>}
  </nav>;
}
