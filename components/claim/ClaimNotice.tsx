import Link from 'next/link';
import type { ReactNode } from 'react';

export default function ClaimNotice({ title, children }: { title: string; children: ReactNode }) {
  return <div className="fp-claim">
    <div className="fp-claim-preview">
      <h1>{title}</h1>
      {children}
      <Link href="/contact" className="fp-claim-open">Contact FreshPick</Link>
    </div>
  </div>;
}
