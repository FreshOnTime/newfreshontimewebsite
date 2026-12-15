'use client';
import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useAuth } from '@/contexts/AuthContext';
import { accountLink } from '@/lib/authNavigation';
import { authenticatedApiFetch } from '@/lib/api/authenticated-fetch';
import { trackAcquisition } from '@/lib/acquisitionAnalytics';

type Props = { options: { href: string; name: string }[]; token: string; totals: Record<string, number> };
export default function CollectionPoll(props: Props) {
  const { user, loading } = useAuth();
  const owner = user?._id || user?.userId;
  return <Ballot key={owner} {...props} owner={loading ? undefined : owner} />;
}
function Ballot({ owner, options, token, totals }: Props & { owner?: string }) {
  const [counts, setCounts] = useState(totals),
    [mine, setMine] = useState<string | null>();
  const [busy, setBusy] = useState(false),
    [notice, setNotice] = useState('');
  const vote = useCallback(
    async (href?: string | null, signal?: AbortSignal) => {
      setBusy(true);
      setNotice('');
      try {
        const res = await authenticatedApiFetch('/api/discovery/votes', {
          method: 'POST',
          body: JSON.stringify({ token, accountId: owner, href }),
          signal,
        });
        const data = await res.json();
        if (!res.ok || data.accountId !== owner) throw Error(data.error || 'Please sign in again.');
        if (signal?.aborted) return;
        setMine(data.mine);
        setCounts(data.totals);
        if (href !== undefined) {
          setNotice(href ? 'Vote saved.' : 'Vote removed.');
          if (href) trackAcquisition('collection_vote');
        }
      } catch (e) {
        if (!signal?.aborted) setNotice(e instanceof Error ? e.message : 'Try again.');
      } finally {
        if (!signal?.aborted) setBusy(false);
      }
    },
    [owner, token],
  );
  useEffect(() => {
    if (!owner) return;
    const controller = new AbortController();
    void vote(undefined, controller.signal);
    return () => controller.abort();
  }, [vote, owner]);
  return (
    <section className="space-y-4">
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {options.map(({ href, name }) => (
          <li key={href} className="border rounded-xl p-5 space-y-4">
            <Link className="font-semibold underline break-words" href={href}>
              {name}
            </Link>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span>
                {counts[href] || 0} {counts[href] === 1 ? 'vote' : 'votes'}
              </span>
              {owner && (
                <button
                  aria-label={(mine === href ? 'Withdraw vote for ' : 'Vote for ') + name}
                  aria-pressed={mine === href}
                  className="fp26-action"
                  disabled={busy || mine === undefined}
                  onClick={() => vote(mine === href ? null : href)}
                >
                  {mine === href ? 'Withdraw vote' : 'Vote'}
                </button>
              )}
            </div>
          </li>
        ))}
      </ul>
      {owner ? (
        <button disabled={busy} className="underline min-h-11" onClick={() => vote()}>
          Refresh votes
        </button>
      ) : (
        <Link className="underline" href={accountLink('/auth/login', '/collections/' + token)}>
          Sign in to vote
        </Link>
      )}
      <p role="status">{notice}</p>
    </section>
  );
}
