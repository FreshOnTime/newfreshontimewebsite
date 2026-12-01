'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, Bell, BookOpen, Bookmark, Compass, Mail, Settings, Store, Heart, ClipboardList } from 'lucide-react';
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
  const [overview,setOverview]=useState<{following:number;requests:number;quoted:number;recent:{id:string;title:string;status:string}[]}|null>();

  useEffect(() => {
    const controller = new AbortController();
    readWorkspace<Inbox>('/api/notifications?limit=3', controller.signal)
      .then(result => { if (!controller.signal.aborted) setNotifications(result); })
      .catch(() => { if (!controller.signal.aborted) setNotifications(null); });
    readWorkspace<{ pagination: { total: number } }>('/api/messages?limit=1&unread=true', controller.signal)
      .then(result => { if (!controller.signal.aborted) setMessages(result.pagination.total); })
      .catch(() => { if (!controller.signal.aborted) setMessages(null); });
    readWorkspace<{following:number;requests:number;quoted:number;recent:{id:string;title:string;status:string}[]}>('/api/discovery/account-overview',controller.signal).then(result=>{if(!controller.signal.aborted)setOverview(result);}).catch(()=>{if(!controller.signal.aborted)setOverview(null);});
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

      <section aria-label="Your activity" className="ws-metrics ws-metrics-featured">
        <WorkspaceMetric label="Saved picks" value={savedStatus.ready?picks.length:'–'} detail="Across your devices" href="/saved" icon={Bookmark} />
        <WorkspaceMetric label="Following" value={unreadCount(overview===null?null:overview?.following)} href="/following" icon={Heart}/>
        <WorkspaceMetric label="Open requests" value={unreadCount(overview===null?null:overview?.requests)} href="/requests" icon={ClipboardList}/>
        <WorkspaceMetric label="Unread messages" value={unreadCount(messages)} href="/profile/messages" icon={Mail} />
      </section>
      <section aria-label="Quick actions"><div className="ws-dashboard-heading"><h2>Pick up where you left off</h2><p>Direct access to your favourite tools</p></div><div className="ws-quick-grid"><WorkspaceLinkRow href="/following" label="Your following feed" detail="Latest from your favourites" icon={Heart}/><WorkspaceLinkRow href="/requests" label="Request a quotation" detail="Custom food or wholesale" icon={ClipboardList}/><WorkspaceLinkRow href="/profile/notifications" label="Notifications" value={unreadCount(notifications===null?null:notifications?.unreadCount)} icon={Bell}/></div>
      </section>

      <div className="ws-columns">
        <section className="ws-panel ws-panel-tint" aria-labelledby="request-summary-title"><h2 id="request-summary-title" className="ws-panel-title">Food requests</h2>{overview===undefined?<p className="ws-note">Loading your requests…</p>:overview===null?<p className="ws-note">Requests are temporarily unavailable.</p>:<><p className="ws-note mb-3">{overview.quoted} quotation(s) awaiting your decision.</p><div className="ws-rows">{overview.recent.map(r=><WorkspaceLinkRow key={r.id} href="/requests" label={r.title} detail={r.status} icon={ClipboardList}/>)}</div>{!overview.recent.length&&<p className="ws-note">No requests yet.</p>}</>}<Link href="/requests" className="ws-button ws-button-primary mt-3">Manage requests <ArrowRight size={15}/></Link></section>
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
