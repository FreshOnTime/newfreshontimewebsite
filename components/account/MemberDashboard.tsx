'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  ArrowRight,
  Bell,
  BookOpen,
  Bookmark,
  Compass,
  Mail,
  Settings,
  Store,
  Heart,
  ClipboardList,
  MapPin,
  CalendarDays,
  Sprout,
  Ticket,
  Search,
} from 'lucide-react';
import { useSavedPicksStatus } from '@/components/makers/SavedPicks';
import { WorkspaceHero, WorkspaceLinkRow, WorkspaceMetric } from '@/components/workspace/WorkspaceContent';
import { readWorkspace } from '@/lib/api/workspace-read';
import DiscoveryPreferences from '@/components/discovery/DiscoveryPreferences';
import FoodRecommendations from './FoodRecommendations';
import { usePassport } from '@/components/discovery/FoodPassport';
import { breakfastStops, breakfastStopHref, breakfastTrailPath } from '@/lib/breakfastTrail';
import {
  discoveryPreferenceKey,
  discoveryPreferencePath,
  normalizeDiscoveryPreference,
} from '@/lib/discoveryPreferences';
import { formatMakerDate } from '@/lib/makers';

type Notice = { _id: string; title: string; createdAt: string; isRead: boolean };
type Inbox = { unreadCount: number; data: Notice[] };

export function MemberDashboard({ name, resumeBusiness }: { name: string; resumeBusiness?: boolean }) {
  const savedStatus = useSavedPicksStatus();
  const { picks } = savedStatus;
  const passport = usePassport();
  const [area, setArea] = useState('');
  useEffect(() => {
    function restore() {
      try {
        const raw = localStorage.getItem(discoveryPreferenceKey);
        setArea(raw ? normalizeDiscoveryPreference(JSON.parse(raw)).area : '');
      } catch {
        setArea('');
      }
    }
    restore();
    window.addEventListener('freshpick:preferences-cleared', restore);
    window.addEventListener('storage', restore);
    return () => {
      window.removeEventListener('freshpick:preferences-cleared', restore);
      window.removeEventListener('storage', restore);
    };
  }, []);
  const remaining = breakfastStops.filter(
    (stop) => !passport.entries.some((entry) => entry.href === breakfastStopHref(stop.id)),
  );
  const nextStop = remaining[0];
  const continuing = nextStop && remaining.length < breakfastStops.length;
  const [notifications, setNotifications] = useState<Inbox | null>();
  const [messages, setMessages] = useState<number | null>();
  const [overview, setOverview] = useState<{
    following: number;
    requests: number;
    quoted: number;
    recent: { id: string; title: string; status: string }[];
  } | null>();

  useEffect(() => {
    const controller = new AbortController();
    readWorkspace<Inbox>('/api/notifications?limit=3', controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) setNotifications(result);
      })
      .catch(() => {
        if (!controller.signal.aborted) setNotifications(null);
      });
    readWorkspace<{ pagination: { total: number } }>('/api/messages?limit=1&unread=true', controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) setMessages(result.pagination.total);
      })
      .catch(() => {
        if (!controller.signal.aborted) setMessages(null);
      });
    readWorkspace<{
      following: number;
      requests: number;
      quoted: number;
      recent: { id: string; title: string; status: string }[];
    }>('/api/discovery/account-overview', controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) setOverview(result);
      })
      .catch(() => {
        if (!controller.signal.aborted) setOverview(null);
      });
    return () => controller.abort();
  }, []);

  const unreadCount = (value: number | null | undefined) =>
    typeof value === 'number' ? (
      value.toLocaleString('en-LK')
    ) : (
      <span aria-label={value === null ? 'Count unavailable' : 'Loading count'}>{value === null ? '–' : '…'}</span>
    );

  return (
    <div className="ws-stack">
      <WorkspaceHero
        title="What would you like to try?"
        description={
          (name ? 'Welcome, ' + name + '. ' : '') +
          'Find places to eat, save your favourites and keep private notes on the dishes you try.'
        }
        action={
          <>
            <Link
              href={discoveryPreferencePath({ scope: 'dining', area })}
              className="ws-button ws-button-primary"
            >
              {area ? 'Eat in ' + area : 'Find places to eat'}
              <ArrowRight size={16} aria-hidden />
            </Link>
            <Link
              href={discoveryPreferencePath({ scope: 'makers', area })}
              className="ws-button ws-button-outline"
            >
              Explore local makers
            </Link>
          </>
        }
        image={
          <Image src="/images/editorial/egg-hopper.webp" alt="" fill sizes="(max-width: 639px) 100vw, (min-width: 1024px) 400px, 45vw" />
        }
      />
      {resumeBusiness && (
        <WorkspaceLinkRow
          href="/dashboard/business-onboarding"
          label="Continue your business application"
          detail="Finish setting up your listing for review"
          icon={Store}
        />
      )}
      <nav aria-label="Your food shortcuts" className="ws-quick-grid">
        <WorkspaceLinkRow
          href="/saved"
          label="Saved picks"
          detail="Places and food to try later"
          icon={Bookmark}
        />
        <WorkspaceLinkRow
          href="/food-passport"
          label="Food Passport"
          detail={
            passport.entries.length
              ? passport.entries.length +
                ' ' +
                (passport.entries.length === 1 ? 'stamp' : 'stamps') +
                ' · View tasting notes'
              : 'Record what you’ve tried'
          }
          icon={Ticket}
        />
        <WorkspaceLinkRow
          href={continuing ? breakfastStopHref(nextStop.id) : breakfastTrailPath}
          label={continuing ? 'Continue breakfast trail' : 'Colombo Breakfast Trail'}
          detail={
            continuing
              ? 'Next stop · ' + nextStop.name
              : !nextStop
                ? 'All three tried · Revisit the map'
                : 'Explore three stops on the map'
          }
          icon={MapPin}
        />
      </nav>
      {(!savedStatus.ready || picks.length > 0) && (
        <section className="ws-panel" aria-labelledby="saved-title">
          <h2 id="saved-title" className="ws-panel-title">
            Recently saved
          </h2>
          {!savedStatus.ready ? (
            <p className="ws-note" role="status">
              {savedStatus.error ? 'Saved picks are temporarily unavailable.' : 'Loading saved picks…'}{' '}
              <Link href="/saved">Open saved picks</Link>
            </p>
          ) : picks.length ? (
            <>
              <div className="ws-rows">
                {picks.slice(0, 3).map((pick) => (
                  <WorkspaceLinkRow
                    key={pick.href}
                    href={pick.href}
                    label={pick.title}
                    detail={pick.kind}
                    icon={Bookmark}
                  />
                ))}
              </div>
              <Link href="/saved" className="ws-button ws-button-outline mt-3">
                All saved picks <ArrowRight size={15} aria-hidden="true" />
              </Link>
            </>
          ) : null}
        </section>
      )}
      <details className="ws-panel">
        <summary className="cursor-pointer font-semibold">Choose a town or change your food preferences</summary>
        <DiscoveryPreferences />
      </details>
      <FoodRecommendations />
      {!!(messages || notifications?.unreadCount || overview?.following || overview?.requests || picks.length) && (
        <section aria-label="Your activity" className="ws-metrics ws-metrics-featured">
          <WorkspaceMetric
            label="Saved picks"
            value={savedStatus.ready ? picks.length : '–'}
            detail="Across your devices"
            href="/saved"
            icon={Bookmark}
          />
          <WorkspaceMetric
            label="Following"
            value={unreadCount(overview === null ? null : overview?.following)}
            href="/following"
            icon={Heart}
          />
          <WorkspaceMetric
            label="Open requests"
            value={unreadCount(overview === null ? null : overview?.requests)}
            href="/requests"
            icon={ClipboardList}
          />
          <WorkspaceMetric
            label="Unread messages"
            value={unreadCount(messages)}
            href="/profile/messages"
            icon={Mail}
          />
        </section>
      )}
      <details className="ws-panel">
        <summary className="cursor-pointer font-semibold">Food guides, events and more</summary>
        <div className="ws-quick-grid mt-3">
          {[
            {
              href: '/food-guide',
              label: 'Food guide & Radar',
              detail: 'Curated finds and recently added businesses',
              icon: Compass,
            },
            {
              href: '/food-feed',
              label: 'FreshPick feed',
              detail: 'Recent products, stories and limited releases',
              icon: Compass,
            },
            {
              href: '/ask-freshpick',
              label: 'Ask FreshPick',
              detail: 'Find food with discovery search',
              icon: Search,
            },
            {
              href: '/price-explorer',
              label: 'Price explorer',
              detail: 'Browse listed prices and budgets',
              icon: Search,
            },
            {
              href: '/experiences',
              label: 'Food events',
              detail: 'Markets, festivals and pop-ups',
              icon: CalendarDays,
            },
            {
              href: '/garden',
              label: 'Grow your own food',
              detail: 'Practical home gardening guides',
              icon: Sprout,
            },
            {
              href: '/kitchen',
              label: 'Cook at home',
              detail: 'Cooking ideas and kitchen guides',
              icon: BookOpen,
            },
            {
              href: '/traditions',
              label: 'Food traditions',
              detail: 'Explore Sri Lankan food heritage',
              icon: BookOpen,
            },
            {
              href: '/this-weekend',
              label: 'This weekend',
              detail: 'Markets, festivals and pop-ups',
              icon: CalendarDays,
            },
            { href: '/in-season', label: 'Seasonal produce', detail: 'Monthly harvest guidance', icon: Sprout },
            {
              href: '/business-of-the-week',
              label: 'Business of the Week',
              detail: 'Meet a local food business',
              icon: Store,
            },
            {
              href: '/newsletter',
              label: 'The Good Food Edit',
              detail: 'Subscribe to our weekly newsletter',
              icon: Mail,
            },
          ].map(({ href, label, detail, icon }) => (
            <WorkspaceLinkRow key={href} href={href} label={label} detail={detail} icon={icon} />
          ))}
        </div>
      </details>
      <div className="ws-columns">
        <section className="ws-panel ws-panel-tint" aria-labelledby="updates-title">
          <h2 id="updates-title" className="ws-panel-title">
            Latest notifications
          </h2>
          {notifications?.unreadCount ? <p className="ws-note">{notifications.unreadCount} unread</p> : null}
          {notifications === undefined ? (
            <p className="ws-note" role="status">
              Loading notifications…
            </p>
          ) : notifications === null ? (
            <p className="ws-note">Notifications are temporarily unavailable.</p>
          ) : notifications.data.length ? (
            <div className="ws-rows">
              {notifications.data.map((notice) => (
                <WorkspaceLinkRow
                  key={notice._id}
                  href="/profile/notifications"
                  label={notice.title}
                  detail={formatMakerDate(notice.createdAt)}
                  value={notice.isRead ? undefined : 'Unread'}
                  icon={Bell}
                />
              ))}
            </div>
          ) : (
            <p className="ws-note">New account and platform updates will appear here.</p>
          )}
          <Link href="/profile/notifications" className="ws-button ws-button-outline mt-3">
            All notifications <ArrowRight size={15} aria-hidden="true" />
          </Link>
        </section>

        {overview?.recent.length ? (
          <section className="ws-panel" aria-labelledby="request-summary-title">
            <h2 id="request-summary-title" className="ws-panel-title">
              Food requests
            </h2>
            <p className="ws-note">{overview.quoted} awaiting your decision</p>
            <div className="ws-rows">
              {overview.recent.map((r) => (
                <WorkspaceLinkRow
                  key={r.id}
                  href="/requests"
                  label={r.title}
                  detail={r.status}
                  icon={ClipboardList}
                />
              ))}
            </div>
          </section>
        ) : null}
        <section className="ws-panel" aria-labelledby="account-actions">
          <h2 id="account-actions" className="ws-panel-title">
            Account tools
          </h2>
          <div className="ws-rows">
            <WorkspaceLinkRow
              href="/profile"
              label="Account settings"
              detail="Update your name and contact information"
              icon={Settings}
            />
            <WorkspaceLinkRow
              href="/profile/messages"
              label="Messages"
              detail="Read messages from the FreshPick team"
              icon={Mail}
            />
          </div>
        </section>

        <section className="ws-panel" aria-labelledby="discover-tools">
          <h2 id="discover-tools" className="ws-panel-title">
            More from FreshPick
          </h2>
          <div className="ws-rows">
            <WorkspaceLinkRow
              href="/requests"
              label="Food requests"
              detail="Manage your quotations and requirements"
              icon={Store}
            />
            <WorkspaceLinkRow
              href="/claims"
              label="Business claims"
              detail="Track your ownership review requests"
              icon={Store}
            />
            <WorkspaceLinkRow
              href="/following"
              label="Following"
              detail="Latest offerings from the businesses you follow"
              icon={Store}
            />
            <WorkspaceLinkRow
              href="/stories"
              label="Food journal"
              detail="Read guides, comparisons and stories"
              icon={BookOpen}
            />
            {!resumeBusiness && (
              <WorkspaceLinkRow href="/dashboard/business-onboarding" label="List your business" icon={Store} />
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
