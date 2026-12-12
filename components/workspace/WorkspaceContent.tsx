import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import Link from 'next/link';
import { cn } from '@/lib/utils';

export function WorkspaceHero({ title, description, action, image }: {
  title: string; description?: string; action?: ReactNode; image?: ReactNode;
}) {
  return (
    <header className={cn('ws-hero', image && 'ws-hero-photo')}>
      <div className="ws-hero-main">
        <h1>{title}</h1>
        {description && <p>{description}</p>}
        {action && <div className="ws-hero-actions">{action}</div>}
      </div>
      {image && <div className="ws-hero-media" aria-hidden="true">{image}</div>}
    </header>
  );
}

export function WorkspaceLinkRow({ href, label, detail, value, icon: Icon }: {
  href: string; label: string; detail?: string; value?: ReactNode; icon: LucideIcon;
}) {
  return (
    <Link href={href} className="ws-row">
      <span className="ws-icon"><Icon size={18} aria-hidden="true" /></span>
      <span className="ws-row-label">
        <strong>{label}</strong>
        {detail && <small>{detail}</small>}
      </span>
      {value !== undefined && <span className="ws-row-value">{value}</span>}
      <ArrowRight size={16} className="ws-row-arrow" aria-hidden="true" />
    </Link>
  );
}

export function WorkspaceMetric({ label, value, icon: Icon, href, detail }: {
  label: string; value: ReactNode; icon: LucideIcon; href?: string; detail?: string;
}) {
  const content = <>
    <span className="ws-metric-top">
      <span className="ws-icon"><Icon size={18} aria-hidden="true" /></span>
      {href && <ArrowUpRight className="ws-row-arrow" size={17} aria-hidden="true" />}
    </span>
    <strong className="ws-metric-value">{value}</strong>
    <span className="ws-metric-label">{label}</span>
    {detail && <small>{detail}</small>}
  </>;
  return href ? <Link className="ws-metric" href={href}>{content}</Link> : <div className="ws-metric">{content}</div>;
}
