"use client";
import { useState, useEffect } from "react";
import { previewKey, readPreview, suggestHandle } from "@/lib/businessPreview";

export function BusinessPreview({ category }: { category: string }) {
  const [name, setName] = useState(""),
    [town, setTown] = useState(""),
    [carry, allow] = useState(false),
    [message, notify] = useState("");
  const [ready, initialize] = useState(false);
  useEffect(() => {
    try {
      const previous = readPreview(
        sessionStorage.getItem(previewKey),
        Date.now(),
      );
      if (previous) {
        setName(previous.name);
        setTown(previous.town);
        allow(true);
      }
    } catch {
      /* Private browsing may disable storage. */
    }
    initialize(true);
  }, []);
  useEffect(() => {
    if (!ready) return;
    try {
      if (carry && name.trim()) {
        sessionStorage.setItem(
          previewKey,
          JSON.stringify({ name, town, created: Date.now() }),
        );
      } else sessionStorage.removeItem(previewKey);
      notify("");
    } catch {
      notify(
        "This browser cannot save your preview. You can still enter the details after sign-in.",
      );
    }
  }, [ready, carry, name, town]);
  return (
    <details className="my-4 rounded-2xl border border-border bg-white p-4 text-left text-[#19271f]">
      <summary className="cursor-pointer font-semibold">
        Preview your page before signing up
      </summary>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <label>
          Business name
          <input
            className="block min-h-11 w-full rounded-lg border p-2"
            value={name}
            maxLength={150}
            autoComplete="organization"
            onChange={(e) => setName(e.target.value)}
          />
        </label>
        <label>
          Town
          <input
            className="block min-h-11 w-full rounded-lg border p-2"
            value={town}
            maxLength={100}
            onChange={(e) => setTown(e.target.value)}
          />
        </label>
      </div>
      <div className="my-4 rounded-xl bg-[#eff7e6] p-5 [overflow-wrap:anywhere]">
        <p className="text-xs font-semibold uppercase tracking-widest">
          Private preview
        </p>
        <p className="my-2 font-serif text-3xl">
          {name.trim() || "Your business"}
        </p>
        <p>
          {category} · {town.trim() || "Sri Lanka"}
        </p>
        {suggestHandle(name) && (
          <p className="mt-3 text-sm">
            Suggested address · freshpick.lk/makers/{suggestHandle(name)}
          </p>
        )}
      </div>
      <p className="text-sm">
        This preview does not reserve an address or publish a listing. After
        approval, choose a public contact and publish from Business Studio.
      </p>
      <label className="mt-3 flex items-start gap-2 text-sm">
        <input
          className="mt-1"
          type="checkbox"
          checked={carry}
          onChange={(e) => allow(e.target.checked)}
        />
        Keep the name and town in this tab for 30 minutes so I can reuse them
        after signing in.
      </label>
      {message && <p role="status">{message}</p>}
    </details>
  );
}

export function ResumePreview({
  apply,
}: {
  apply: (name: string, town: string) => void;
}) {
  const [draft, set] = useState<ReturnType<typeof readPreview>>(null);
  useEffect(() => {
    try {
      const p = readPreview(sessionStorage.getItem(previewKey), Date.now());
      set(p);
      if (!p) sessionStorage.removeItem(previewKey);
    } catch {
      /* Storage is optional. */
    }
  }, []);
  function finish(use: boolean) {
    try {
      const p = readPreview(sessionStorage.getItem(previewKey), Date.now());
      sessionStorage.removeItem(previewKey);
      if (use && p && draft && p.name === draft.name && p.town === draft.town)
        apply(p.name, p.town);
    } catch {
      // Manual entry remains available if browser storage changes.
    } finally {
      set(null);
    }
  }
  if (!draft) return null;
  return (
    <aside className="mb-5 rounded-xl border bg-white p-4 [overflow-wrap:anywhere]">
      <p>Use the details from this tab’s preview?</p>
      <p className="font-semibold">
        {[draft.name, draft.town].filter(Boolean).join(" · ")}
      </p>
      <button
        type="button"
        className="mr-4 min-h-11 underline"
        onClick={() => finish(true)}
      >
        Use these details
      </button>
      <button
        type="button"
        className="min-h-11 underline"
        onClick={() => finish(false)}
      >
        Discard preview
      </button>
    </aside>
  );
}
