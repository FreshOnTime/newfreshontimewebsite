'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, Bell, BookOpen, Bookmark, Compass, Mail, Settings, Store } from 'lucide-react';
import { useSavedPicks, useSavedPicksStatus } from '@/components/makers/SavedPicks';
import { WorkspaceHero, WorkspaceLinkRow, WorkspaceMetric } from '@/components/workspace/WorkspaceContent';
import { readWorkspace } from '@/lib/api/workspace-read';
import { formatMakerDate } from '@/lib/makers';

type Notice = { _id: string; title: string; createdAt: string; isRead: boolean };
type Inbox = { unreadCount: number; data: Notice[] };

export function MemberDashboard({ name, resumeBusiness }: { name: string; resumeBusiness?: boolean }) {
  const picks = useSavedPicks();
  const savedStatus = useSavedPicksStatus();
  const [notifications, setNotifications] = useState<Inbox | null>();
  const [messages, setMessages] = useState<number | null>();

  useEffect(() => {
    const controller = new AbortController();
    readWorkspace<Inbox>('/api/notifications?limit=3', controller.signal)
      .then(result => { if (!controller.signal.aborted) setNotifications(result); })
      .catch(() => { if (!controller.signal.aborted) setNotifications(null); });
    readWorkspace<{ pagination: { total: number } }>('/api/messages?limit=1&unread=true', controller.signal)
      .then(result => { if (!controller.signal.aborted) setMessages(result.pagination.total); })
      .catch(() => { if (!controller.signal.aborted) setMessages(null); });
    return () => controller.abort();
  }, []);

  const unreadCount = (value: number | null | undefined) => typeof value === 'number'
    ? value.toLocaleString('en-LK')
    : <span aria-label={value === null ? 'Count unavailable' : 'Loading count'}>{value === null ? '–' : '…'}</span>;

  return (
    <div className="ws-stack">
      <WorkspaceHero
        title="Your FreshPick account"
        description={name ? `Welcome, ${name}. Pick up where you left off or find something new.` : 'Pick up where you left off or find something new.'}
        action={<Link href="/discover" className="ws-button ws-button-primary">Explore Sri Lankan food <ArrowRight size={16} aria-hidden="true" /></Link>}
        image={<Image src="/images/editorial/kitchen-basket.webp" alt="" fill sizes="(min-width: 1024px) 400px, 45vw" />}
      />

      <section aria-label="Your activity" className="ws-metrics ws-metrics-three">
        <WorkspaceMetric label="Saved picks" value={savedStatus.ready?picks.length:'–'} detail="Across your devices" href="/saved" icon={Bookmark} />
        <WorkspaceMetric label="Unread messages" value={unreadCount(messages)} href="/profile/messages" icon={Mail} />
        <WorkspaceMetric label="Unread notifications" value={unreadCount(notifications === null ? null : notifications?.unreadCount)} href="/profile/notifications" icon={Bell} />
      </section>

      <div className="ws-columns">
        <section className="ws-panel" aria-labelledby="saved-title">
          <h2 id="saved-title" className="ws-panel-title">Recently saved</h2>
          {!savedStatus.ready ? <p className="ws-note" role="status">{savedStatus.error?'Saved picks are temporarily unavailable.':'Loading saved picks…'} <Link href="/saved">Open saved picks</Link></p> : picks.length ? <>
            <div className="ws-rows">{picks.slice(0, 3).map(pick => <WorkspaceLinkRow key={pick.href} href={pick.href} label={pick.title} detail={pick.kind} icon={Bookmark} />)}</div>
            <Link href="/saved" className="ws-button ws-button-outline mt-3">All saved picks <ArrowRight size={15} aria-hidden="true" /></Link>
          </> : <>
            <p className="ws-note">Save a business, dish or story as you explore and it will appear here.</p>
            <Link href="/discover" className="ws-button ws-button-outline mt-3"><Compass size={17} aria-hidden="true" /> Discover food</Link>
          </>}
        </section>

        <section className="ws-panel ws-panel-tint" aria-labelledby="updates-title">
          <h2 id="updates-title" className="ws-panel-title">Latest notifications</h2>
          {notifications === undefined ? <p className="ws-note" role="status">Loading notifications…</p>
            : notifications === null ? <p className="ws-note">Notifications are temporarily unavailable.</p>
            : notifications.data.length ? <div className="ws-rows">
              {notifications.data.map(notice => <WorkspaceLinkRow key={notice._id} href="/profile/notifications" label={notice.title}
                detail={formatMakerDate(notice.createdAt)} value={notice.isRead ? undefined : 'Unread'} icon={Bell} />)}
            </div> : <p className="ws-note">New account and platform updates will appear here.</p>}
          <Link href="/profile/notifications" className="ws-button ws-button-outline mt-3">All notifications <ArrowRight size={15} aria-hidden="true" /></Link>
        </section>

        <section className="ws-panel" aria-labelledby="account-actions">
          <h2 id="account-actions" className="ws-panel-title">Account tools</h2>
          <div className="ws-rows">
            <WorkspaceLinkRow href="/profile" label="Account settings" detail="Update your name and contact information" icon={Settings} />
            <WorkspaceLinkRow href="/profile/messages" label="Messages" detail="Read messages from the FreshPick team" icon={Mail} />
          </div>
        </section>

        <section className="ws-panel" aria-labelledby="discover-tools">
          <h2 id="discover-tools" className="ws-panel-title">More from FreshPick</h2>
          <div className="ws-rows">
            <WorkspaceLinkRow href="/requests" label="Food requests" detail="Manage your quotations and requirements" icon={Store} />
            <WorkspaceLinkRow href="/claims" label="Business claims" detail="Track your ownership review requests" icon={Store} />
            <WorkspaceLinkRow href="/following" label="Following" detail="Latest offerings from the businesses you follow" icon={Store} />
            <WorkspaceLinkRow href="/stories" label="Food journal" detail="Read guides, comparisons and stories" icon={BookOpen} />
            <WorkspaceLinkRow href="/dashboard/business-onboarding" label={resumeBusiness ? 'Continue your business application' : 'List your business'} icon={Store} />
          </div>
        </section>
      </div>
    </div>
  );
}
