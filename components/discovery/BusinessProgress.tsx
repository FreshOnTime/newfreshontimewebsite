"use client";
import { useState, useEffect } from "react";
import {
  percent,
  upcoming,
  type EnquiryStats,
  type activationStatus,
} from "@/lib/businessProgress";

export function ActivationReport({
  profiles,
}: {
  profiles: {
    name: string;
    id: string;
    readiness: ReturnType<typeof activationStatus>;
  }[];
}) {
  const incomplete = profiles.filter(
    (p) => p.readiness.blockers.length || p.readiness.missingTown,
  );
  return (
    <section className="fp-growth-panel border border-border rounded-xl p-5 space-y-3">
      <h2 className="text-xl font-semibold">Business activation</h2>
      <p>
        {profiles.filter((p) => !p.readiness.blockers.length).length} of{" "}
        {profiles.length} approved businesses on this page can receive guest
        requests.
      </p>
      <p className="text-sm">
        Use the business pages under Manual business entitlements to review more
        profiles. Town helps with local searches.
      </p>
      {incomplete.map((p) => (
        <div key={p.id} className="border-t pt-3">
          <strong>{p.name}</strong>
          <ul className="list-disc pl-5 text-sm">
            {p.readiness.blockers.map((b) => (
              <li key={b}>{b}</li>
            ))}
            {p.readiness.missingTown && (
              <li>Add a town to match local searches</li>
            )}
          </ul>
        </div>
      ))}
    </section>
  );
}

export function EnquiryReview({
  stats,
  rows,
}: {
  stats: EnquiryStats;
  rows: Parameters<typeof upcoming>[0];
}) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 60000);
    return () => clearInterval(id);
  }, []);
  const tasks = upcoming(rows, now);
  const [expanded, expand] = useState(false);
  return (
    <section className="fp-growth-panel border border-border rounded-xl p-5 space-y-4">
      <h2 className="text-xl font-semibold">Enquiries and follow-ups</h2>
      <p className="text-sm">
        Requests received in the past 30 days, including closed requests.
        Customers confirm orders with you directly.
      </p>
      <dl className="grid gap-3 sm:grid-cols-3">
        {[
          ["Received", stats.received, "Requests"],
          [
            "Quoted",
            stats.quoted,
            percent(stats.quoted, stats.received) + " of requests",
          ],
          [
            "Selected",
            stats.selected,
            percent(stats.selected, stats.quoted) + " of quotes",
          ],
        ].map(([label, n, hint]) => (
          <div key={label} className="fp-growth-metric rounded-lg p-4">
            <dt>{label}</dt>
            <dd className="text-2xl font-semibold">{n}</dd>
            <dd className="text-sm">
              {String(hint).startsWith("—") ? "No rate yet" : hint}
            </dd>
          </div>
        ))}
      </dl>
      <h3 className="font-semibold">Next actions</h3>
      <p className="text-sm">
        Based on your latest 100 requests. Set a follow-up date under Private
        lead management. Dates use Sri Lanka time.
      </p>
      {!tasks.length && (
        <p>No pending quotes or scheduled follow-ups in this list.</p>
      )}
      <ul>
        {tasks.slice(0, expanded ? tasks.length : 5).map((t) => (
          <li
            key={t.id}
            className="flex flex-wrap gap-2 items-center justify-between border-t py-3"
          >
            <a
              href={"#request-" + t.id}
              className="underline font-medium [overflow-wrap:anywhere]"
            >
              {t.title}
            </a>
            <span className="text-sm">
              {t.label} ·{" "}
              <time dateTime={t.date}>
                {new Date(t.date + "T00:00:00+05:30").toLocaleDateString(
                  "en-LK",
                  { timeZone: "Asia/Colombo", dateStyle: "medium" },
                )}
              </time>
            </span>
          </li>
        ))}
      </ul>
      {tasks.length > 5 && (
        <button className="underline" onClick={() => expand(!expanded)}>
          {expanded ? "Show fewer" : "Show all " + tasks.length + " actions"}
        </button>
      )}
    </section>
  );
}
