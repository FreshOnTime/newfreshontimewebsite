'use client';

import { useEffect, useState } from 'react';
import { CheckCircle2, Circle } from 'lucide-react';
import { authenticatedApiFetch } from '@/lib/api/authenticated-fetch';
import { checklistSteps, type ProfileChecklist } from '@/lib/profileChecklist';

/** Shown to an owner who claimed their page, until the profile is complete. */
export default function LiveChecklist({ onStep }: { onStep: (step: 'photo' | 'offerings' | 'description') => void }) {
  const [data, setData] = useState<{ live: boolean; checklist: ProfileChecklist } | null>(null);
  useEffect(() => {
    let active = true;
    void authenticatedApiFetch('/api/business/requests', { cache: 'no-store' }).then(response => response.ok ? response.json() : null)
      .then(body => { if (active && body?.business?.claimed) setData({ live: body.business.live, checklist: body.checklist }); })
      .catch(() => { /* The studio works without the checklist. */ });
    return () => { active = false; };
  }, []);
  if (!data || data.checklist.complete) return null;
  return <section className="ws-panel ws-panel-tint" aria-labelledby="live-title">
    <h2 id="live-title" className="ws-panel-title">{data.live ? 'Your page is live' : 'Finish your page'}</h2>
    <ul className="grid gap-1 text-sm">
      {checklistSteps.map(step => {
        const complete = data.checklist[step.key];
        const Icon = complete ? CheckCircle2 : Circle;
        return <li key={step.key} className="flex items-center gap-2">
          <Icon size={17} className="shrink-0" aria-hidden="true" />
          {complete ? <span>{step.label}<span className="sr-only"> complete</span></span>
            : <button type="button" className="min-h-11 text-left font-semibold underline underline-offset-4" onClick={() => onStep(step.key === 'photo' ? 'photo' : step.key === 'description' ? 'description' : 'offerings')}>{step.label}</button>}
        </li>;
      })}
    </ul>
  </section>;
}
