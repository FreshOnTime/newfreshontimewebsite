'use client';

import type { ReactNode } from 'react';
import { Loader2 } from 'lucide-react';
import { WorkspaceHero } from '@/components/workspace/WorkspaceContent';
import { AccountWorkspace } from './AccountWorkspace';

export function AccountPage({ title, description, action, children }: { title: string; description: string; action?: ReactNode; children: ReactNode }) {
  return (
    <AccountWorkspace section={title}>
      <div className="ws-stack ws-account-page">
        <WorkspaceHero title={title} description={description} action={action} />
        {children}
      </div>
    </AccountWorkspace>
  );
}

export function AccountState({ title, description, action, error = false }: { title: string; description?: string; action?: ReactNode; error?: boolean }) {
  return (
    <section role={error ? 'alert' : undefined} className="ws-panel py-8">
      <h2 className="text-xl font-normal text-brand-green">{title}</h2>
      {description && <p className="mt-3 max-w-lg text-sm leading-6 text-muted-foreground">{description}</p>}
      {action && <div className="mt-6 flex flex-wrap gap-3">{action}</div>}
    </section>
  );
}

export function AccountLoading({ label }: { label: string }) {
  return <div role="status" className="flex items-center gap-3 py-8 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />{label}</div>;
}

export const accountButton = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-brand-green-deep px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-green disabled:opacity-50';
export const accountSecondaryButton = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-brand-green/20 bg-white px-5 py-2.5 text-sm font-semibold text-brand-green transition-colors hover:border-brand-green disabled:opacity-50';
