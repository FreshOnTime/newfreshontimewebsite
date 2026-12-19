'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/contexts/AuthContext';
import { foodKinds, type FoodChoice } from '@/lib/foodPreferences';
import { makerItemPath } from '@/lib/makers';
import { authenticatedApiFetch } from '@/lib/api/authenticated-fetch';
import { readWorkspace } from '@/lib/api/workspace-read';

type Picks = {
  accountId: string;
  preferences: FoodChoice;
  items: { id: string; name: string; kind: string; slug: string;
    supplier: { makerHandle: string; name: string; makerTown: string | null } }[];
};
const endpoint = '/api/discovery/recommendations';
const empty: FoodChoice = { town: '', kinds: [] };

export default function FoodRecommendations() {
  const { user } = useAuth();
  const id = user?._id || user?.userId;
  return id ? <PersonalPicks key={id} accountId={id} /> : null;
}

function PersonalPicks({accountId}: {accountId: string}) {
  const [data, setData] = useState<Picks>();
  const [choice, setChoice] = useState<FoodChoice>(empty);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [reload, setReload] = useState(0);
  const [notice, setNotice] = useState('');
  useEffect(() => {
    const controller = new AbortController();
    readWorkspace<Picks>(endpoint, controller.signal).then(result => {
      if (controller.signal.aborted) return;
      if (result.accountId !== accountId) throw new Error();
      setData(result);
      setChoice(result.preferences);
    }).catch(() => { if (!controller.signal.aborted) setError('Could not load your food picks.'); });
    return () => controller.abort();
  }, [accountId, reload]);

  async function save(preferences: FoodChoice) {
    setBusy(true);
    setNotice('');
    setError('');
    try {
      const response = await authenticatedApiFetch(endpoint, {
        method: 'PUT', headers: {'Content-Type':'application/json'},
        body: JSON.stringify({ accountId, preferences }),
      });
      const result = await response.json();
      if (!response.ok || result.accountId !== accountId) throw new Error(result.error || 'Refresh and try again.');
      setData(result);
      setChoice(result.preferences);
      setNotice(result.preferences.kinds.length || result.preferences.town ? 'Preferences saved to your account.' : 'Account preferences cleared.');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not update your picks.');
    } finally { setBusy(false); }
  }

  return <section className="ws-panel space-y-4" aria-labelledby="account-food-picks">
    <h2 id="account-food-picks" className="ws-panel-title">Food picks for you</h2>
    {error && <p role="alert">{error} {!data && <button className="underline" onClick={() => {setError('');setReload(n=>n+1);}}>Retry</button>}</p>}
    {!data && !error && <p role="status">Loading your picks…</p>}
    {data && <>
      <form onSubmit={event=>{event.preventDefault(); void save(choice);}}>
        <fieldset disabled={busy} className="space-y-3">
          <legend className="text-sm">Choose a town and the food you like. These picks follow your account across devices.</legend>
          <label className="grid gap-1 text-sm">Preferred town
            <input className="min-h-11 rounded-lg border bg-background px-3 text-base" maxLength={100} placeholder="All towns" value={choice.town}
              onChange={e=>setChoice({...choice,town:e.target.value})}/>
          </label>
          <div className="flex flex-wrap gap-2">
            {foodKinds.map(kind=>{
              const chosen=choice.kinds.includes(kind);
              return <button type="button" key={kind} aria-pressed={chosen}
                className="min-h-11 rounded-full border px-4 text-sm aria-pressed:bg-brand-green aria-pressed:text-white"
                onClick={()=>setChoice({...choice,kinds:chosen?choice.kinds.filter(k=>k!==kind):[...choice.kinds,kind]})}>{kind}</button>;
            })}
          </div>
          <button className="ws-button ws-button-dark" type="submit">{busy?'Updating…':'Save and refresh picks'}</button>
          <button className="ml-3 min-h-11 underline" type="button" onClick={()=>void save(empty)}>Clear account preferences</button>
        </fieldset>
      </form>
      <p role="status" className="text-sm">{notice}</p>
      <h3 className="font-semibold">Newest listings{data.preferences.town ? ' in '+data.preferences.town : ' across Sri Lanka'}</h3>
      {data.items.length ? <ul className="grid gap-3 sm:grid-cols-2">
        {data.items.map(item=><li key={item.id}>
          <Link className="block h-full break-words rounded-xl border p-4 hover:bg-secondary" href={makerItemPath(item.supplier.makerHandle,item.slug)}>
            <strong>{item.name}</strong>
            <span className="mt-1 block text-sm">{[item.kind,item.supplier.name,item.supplier.makerTown].filter(Boolean).join(' · ')}</span>
          </Link>
        </li>)}
      </ul> : <p>No matching food yet. Try another town or <Link href="/food-products" className="underline">browse all food products</Link>.</p>}
    </>}
  </section>;
}
