"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { foodSpecialties as businessSpecialties, specialtyLabel } from "@/lib/businessSpecialties";
import { businessTypeLabel } from "@/lib/businessTypes";
import { displayRequestStatus } from "@/lib/growthPlatform";
import type { Criteria, GuestData, GuestRow, Match } from "@/lib/guestQuotes";
const panel =
  "fp-growth-panel space-y-4 min-w-0 border border-border bg-background p-5 md:p-7 rounded-2xl";
const field =
  "mt-1 block w-full min-w-0 min-h-12 rounded-lg border border-border bg-white text-base text-fp-charcoal px-3 py-2 font-normal";
const action = "fp-growth-action px-5 min-h-12 disabled:opacity-60";
const secondary = "min-h-11 underline text-sm font-semibold";
const endpoint = "/api/growth/guest";
class SessionEnded extends Error {}
async function api<T>(body?: object, signal?: AbortSignal): Promise<T> {
  const r = await fetch(endpoint, {
    method: body ? "POST" : "GET",
    cache: "no-store",
    signal,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await r.json().catch(() => null);
  if (r.status === 401)
    throw new SessionEnded("Your session changed. Verify your email again.");
  if (!r.ok || !data) throw Error(data?.error || "Please try again later.");
  return data;
}
const read = async (signal?: AbortSignal) => {
  const data = await api<GuestData>(undefined, signal);
  return data.inboxId ? data : null;
};
const dateLabel = (value: string) =>
  new Date(value).toLocaleDateString("en-LK", {
    timeZone: "Asia/Colombo",
    dateStyle: "medium",
  });
const money = (n: number) => "LKR " + n.toLocaleString("en-LK");
export default function GuestQuotes({
  direct,
  initial,
}: {
  direct?: string;
  initial: Criteria["kind"];
}) {
  const [criteria, edit] = useState<Criteria>({
    kind: initial,
    town: "",
    specialty: null,
    direct,
  });
  const [matches, list] = useState<Match[] | null>(null),
    [more, setMore] = useState(false),
    [ids, select] = useState<string[]>([]);
  const [inbox, open] = useState<GuestData | null>(null),
    [challenge, verify] = useState(""),
    [email, setEmail] = useState("");
  const [busy, lock] = useState(true),
    [error, fail] = useState(""),
    [notice, say] = useState("");
  const [draft, update] = useState({
    title: "",
    requirement: "",
    quantity: "",
    date: "",
    budget: "",
  });
  const [consent, agree] = useState(false);
  const batch = useRef(""),
    pending = useRef(false);
  const status = useRef<HTMLDivElement>(null);
  const inboxRef = useRef<HTMLElement>(null);
  useEffect(() => {
    const controller = new AbortController();
    read(controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) open(data);
      })
      .catch(() => {
        if (!controller.signal.aborted)
          fail("Cannot check your inbox. Please refresh.");
      })
      .finally(() => {
        if (!controller.signal.aborted) lock(false);
      });
    return () => controller.abort();
  }, []);
  async function run(work: () => Promise<void>) {
    if (pending.current || busy) return;
    pending.current = true;
    lock(true);
    fail("");
    say("");
    try {
      await work();
    } catch (e) {
      if (e instanceof SessionEnded) {
        open(null);
        verify("");
        agree(false);
      }
      fail(e instanceof Error ? e.message : "Please try again.");
      requestAnimationFrame(() => status.current?.focus());
    } finally {
      pending.current = false;
      lock(false);
    }
  }
  function change(patch: Partial<Criteria>) {
    edit({ ...criteria, ...patch });
    list(null);
    select([]);
    agree(false);
    batch.current = "";
    fail("");
    say("");
  }
  async function search() {
    const data = await api<{ matches: Match[]; more: boolean }>({
      action: "match",
      ...criteria,
    });
    list(data.matches);
    setMore(data.more);
    select([]);
    agree(false);
  }
  async function code(website: string) {
    const result = await api<{ challenge: string }>({
      action: "code",
      email,
      website,
    });
    verify(result.challenge);
  }
  async function confirm(value: string) {
    await api({ action: "verify", challenge, code: value });
    verify("");
    setEmail("");
    const data = await read();
    if (!data) throw Error("Allow cookies in this browser and verify again.");
    open(data);
    say("Email verified. Review your request before sending.");
  }
  async function refresh() {
    const data = await read();
    open(data);
    if (!data) throw new SessionEnded();
  }
  async function send() {
    if (!inbox) return;
    if (!batch.current) batch.current = crypto.randomUUID();
    const result = await api<{ status: string }>({
      action: "send",
      inboxId: inbox.inboxId,
      batchId: batch.current,
      ...criteria,
      ...draft,
      quantity: Number(draft.quantity),
      budget: draft.budget ? Number(draft.budget) : null,
      supplierIds: ids,
      consent,
    });
    select([]);
    agree(false);
    batch.current = "";
    update({ title: "", requirement: "", quantity: "", date: "", budget: "" });
    say(
      result.status === "duplicate"
        ? "Already sent. Check your inbox."
        : "Request sent. Check your inbox for replies.",
    );
    await refresh();
    requestAnimationFrame(() => inboxRef.current?.focus());
  }
  async function decide(r: GuestRow, action: "select" | "close") {
    if (!inbox) return;
    await api({
      action,
      inboxId: inbox.inboxId,
      requestId: r.id,
      version: r.updatedAt,
      ...(action === "select" ? { amount: r.quoteAmount } : {}),
    });
    await refresh();
    say(
      action === "select"
        ? "Quote selected. Contact the business to confirm details."
        : "Request closed.",
    );
  }
  const groups = new Map<string, GuestRow[]>();
  for (const r of inbox?.requests || []) {
    const key = r.batchId ?? r.id;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(r);
  }
  return (
    <>
      <div className="grid min-w-0 gap-6 lg:grid-cols-[1.15fr_1fr] items-start">
        <div className="space-y-5 min-w-0">
          <form
            className={panel}
            onSubmit={(e) => {
              e.preventDefault();
              void run(search);
            }}
          >
            <fieldset className="space-y-4 min-w-0" disabled={busy}>
              <legend className="text-xl font-semibold">
                1. Find a business
              </legend>
              {criteria.direct && (
                <p>
                  Searching the selected business only.{" "}
                  <button
                    type="button"
                    className={secondary}
                    onClick={() => change({ direct: undefined })}
                  >
                    Search all businesses
                  </button>
                </p>
              )}
              <label className="block font-medium">
                Request type
                <select
                  className={field}
                  value={criteria.kind}
                  onChange={(e) =>
                    change({ kind: e.target.value as Criteria["kind"] })
                  }
                >
                  <option value="custom">Custom food order</option>
                  <option value="catering">Catering</option>
                  <option value="bulk">Bulk order</option>
                </select>
              </label>
              <div className="grid gap-3 sm:grid-cols-2">
                <label>
                  Business town (optional)
                  <input
                    className={field}
                    maxLength={100}
                    placeholder="Any town"
                    value={criteria.town}
                    onChange={(e) => change({ town: e.target.value })}
                  />
                </label>
                <label>
                  Speciality
                  <select
                    className={field}
                    value={criteria.specialty || ""}
                    onChange={(e) =>
                      change({
                        specialty:
                          (e.target.value as Criteria["specialty"]) || null,
                      })
                    }
                  >
                    <option value="">Any speciality</option>
                    {businessSpecialties.map((k) => (
                      <option value={k} key={k}>
                        {specialtyLabel(k)}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <p className="text-sm">
                Town matches the listed town exactly. Catering matches caterers
                and event catering specialists. Confirm delivery, capacity and
                pricing directly.
              </p>
              <button className={action}>Find matches</button>
              {matches &&
                (!matches.length ? (
                  <div role="status">
                    No eligible businesses match. Try another town or
                    speciality, or{" "}
                    <Link className="underline" href="/makers">
                      browse the directory
                    </Link>
                    . Nothing has been sent.
                    <p className="mt-3">
                      <Link
                        className="underline"
                        href="/contact?topic=quote-help"
                        target="_blank"
                        rel="noopener"
                      >
                        Ask FreshPick for help finding a business
                      </Link>
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <p role="status">
                      {ids.length} of 5 selected.{" "}
                      {more
                        ? "First 50 results. Narrow the filters to see more."
                        : ""}
                    </p>
                    <div className="max-h-80 overflow-y-auto">
                      {matches.map((m) => (
                        <div
                          key={m.id}
                          className="border-b flex items-center justify-between gap-3 py-3"
                        >
                          <label className="flex gap-3 items-center min-h-12 [overflow-wrap:anywhere]">
                            <input
                              type="checkbox"
                              checked={ids.includes(m.id)}
                              disabled={ids.length >= 5 && !ids.includes(m.id)}
                              onChange={(e) => {
                                select(
                                  e.target.checked
                                    ? [...ids, m.id]
                                    : ids.filter((id) => id !== m.id),
                                );
                                agree(false);
                                batch.current = "";
                              }}
                            />
                            <span>
                              <strong>{m.name}</strong>
                              <span className="block text-sm">
                                {[
                                  businessTypeLabel(m.businessType),
                                  m.makerTown,
                                ]
                                  .filter(Boolean)
                                  .join(" · ")}
                              </span>
                            </span>
                          </label>
                          <Link
                            href={"/makers/" + m.makerHandle}
                            target="_blank"
                            rel="noopener"
                            aria-label={"View " + m.name}
                            className={secondary}
                          >
                            View
                          </Link>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
            </fieldset>
          </form>
          <form
            className={panel}
            onSubmit={(e) => {
              e.preventDefault();
              void run(send);
            }}
          >
            <fieldset
              disabled={busy}
              className="space-y-4 min-w-0"
              onChange={() => {
                batch.current = "";
              }}
            >
              <legend className="text-xl font-semibold">
                2. Describe your request
              </legend>
              <label className="block">
                What do you need?
                <input
                  className={field}
                  required
                  minLength={3}
                  maxLength={100}
                  placeholder={
                    criteria.kind === "catering"
                      ? "Office lunch buffet"
                      : "Assorted gift boxes"
                  }
                  value={draft.title}
                  onChange={(e) => update({ ...draft, title: e.target.value })}
                />
              </label>
              <div className="grid gap-3 sm:grid-cols-2">
                {(["quantity", "date", "budget"] as const).map((k) => (
                  <label key={k}>
                    {k === "date"
                      ? "Needed by (Sri Lanka)"
                      : k === "budget"
                        ? "Total budget in LKR (optional)"
                        : criteria.kind === "catering"
                          ? "Number of guests"
                          : "Quantity"}
                    <input
                      className={field}
                      type={k === "date" ? "date" : "number"}
                      min={k === "date" ? undefined : 1}
                      max={
                        k === "quantity"
                          ? 100000
                          : k === "budget"
                            ? 100000000
                            : undefined
                      }
                      required={k !== "budget"}
                      value={draft[k]}
                      onChange={(e) =>
                        update({ ...draft, [k]: e.target.value })
                      }
                    />
                  </label>
                ))}
              </div>
              <label className="block">
                Details
                <textarea
                  className={field}
                  rows={4}
                  required
                  minLength={3}
                  maxLength={1300}
                  value={draft.requirement}
                  onChange={(e) =>
                    update({ ...draft, requirement: e.target.value })
                  }
                  placeholder="Include portion or pack size, delivery area and timing."
                />
              </label>
              <p className="text-sm">
                Leave out phone numbers, email, links, exact addresses, health
                and payment details.
              </p>
              {!inbox && (
                <a href="#quote-inbox" className={secondary}>
                  Verify my email to send
                </a>
              )}
              {ids.length > 0 && (
                <p>
                  Send to{" "}
                  {matches
                    ?.filter((m) => ids.includes(m.id))
                    .map((m) => m.name)
                    .join(", ")}
                </p>
              )}
              <label className="flex gap-2 items-start">
                <input
                  type="checkbox"
                  className="mt-1"
                  required
                  checked={consent}
                  onChange={(e) => agree(e.target.checked)}
                />
                I agree to share this request with the selected businesses.
                FreshPick keeps my email private and may email me about replies.
              </label>
              <button
                className={action}
                disabled={!ids.length || !inbox || !consent}
              >
                Send request
              </button>
            </fieldset>
          </form>
        </div>
        <section
          ref={inboxRef}
          tabIndex={-1}
          id="quote-inbox"
          className={panel + " scroll-mt-28"}
        >
          <h2 className="text-xl font-semibold">Your guest inbox</h2>
          <div tabIndex={-1} ref={status} className="space-y-2">
            <p role="status">{busy ? "Working…" : notice}</p>
            {error && (
              <p className="text-red-800" role="alert">
                {error}
              </p>
            )}
          </div>
          {!inbox ? (
            <>
              <p>
                Verify your email before sending. Return here with the same
                email to read replies. Access lasts 24 hours or until you verify
                on another device.
              </p>
              {!challenge ? (
                <form
                  className="space-y-3"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const f = new FormData(e.currentTarget);
                    void run(() => code(String(f.get("website") || "")));
                  }}
                >
                  <input
                    name="website"
                    hidden
                    tabIndex={-1}
                    autoComplete="off"
                  />
                  <label className="block">
                    Email address
                    <input
                      type="email"
                      autoComplete="email"
                      className={field}
                      value={email}
                      maxLength={254}
                      required
                      onChange={(e) => setEmail(e.target.value)}
                    />
                  </label>
                  <button className={action} disabled={busy}>
                    Email me a code
                  </button>
                </form>
              ) : (
                <form
                  className="space-y-3"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const value = new FormData(e.currentTarget).get("code");
                    void run(() => confirm(String(value)));
                  }}
                >
                  <p>
                    Check {email} for a six-digit code. It expires in ten
                    minutes.
                  </p>
                  <label className="block">
                    Verification code
                    <input
                      className={field}
                      name="code"
                      inputMode="numeric"
                      required
                      pattern="[0-9]{6}"
                      autoComplete="one-time-code"
                    />
                  </label>
                  <button className={action} disabled={busy}>
                    Verify email
                  </button>{" "}
                  <button
                    className={secondary}
                    disabled={busy}
                    type="button"
                    onClick={() => verify("")}
                  >
                    Change email or request another code
                  </button>
                </form>
              )}
            </>
          ) : (
            <>
              <div className="flex justify-between gap-3">
                <button
                  className={secondary}
                  disabled={busy}
                  onClick={() => run(refresh)}
                >
                  Refresh replies
                </button>
                <button
                  className={secondary}
                  disabled={busy}
                  onClick={() =>
                    run(async () => {
                      await api({ action: "logout", inboxId: inbox.inboxId });
                      open(null);
                      agree(false);
                      say("Guest inbox closed.");
                    })
                  }
                >
                  Sign out of inbox
                </button>
              </div>
              {!groups.size && (
                <p>
                  No requests yet. Select at least one business and complete
                  your request.
                </p>
              )}
              {[...groups.entries()].map(([key, rows]) => (
                <article
                  key={key}
                  className="border-t py-4 space-y-3 [overflow-wrap:anywhere]"
                >
                  <h3 className="font-semibold text-lg">{rows[0].title}</h3>
                  <p>
                    {rows[0].quantity} · {dateLabel(rows[0].neededBy)} ·{" "}
                    {rows[0].budget
                      ? money(rows[0].budget) + " budget"
                      : "No budget specified"}
                  </p>
                  <p className="whitespace-pre-line">{rows[0].requirement}</p>
                  {rows.map((r) => {
                    const state = displayRequestStatus(r.status, r.neededBy);
                    return (
                      <div
                        key={r.id}
                        className="rounded-xl border p-4 space-y-2"
                      >
                        <h4 className="font-medium">
                          {r.supplier?.makerHandle ? (
                            <Link
                              className="underline"
                              href={"/makers/" + r.supplier.makerHandle}
                            >
                              {r.supplier.name}
                            </Link>
                          ) : (
                            "Business unavailable"
                          )}
                        </h4>
                        <p>
                          {state}
                          {r.quoteAmount !== null
                            ? " · " + money(r.quoteAmount)
                            : ""}
                        </p>
                        <p className="whitespace-pre-line">{r.quoteTerms}</p>
                        {state === "quoted" && r.supplier && (
                          <details>
                            <summary className="cursor-pointer font-semibold">
                              Choose this quote
                            </summary>
                            <p>
                              This closes the other open requests in this group.
                              Contact the business to confirm your order.
                            </p>
                            <button
                              disabled={busy}
                              className={action}
                              onClick={() => run(() => decide(r, "select"))}
                            >
                              Confirm selection
                            </button>
                          </details>
                        )}
                        {state === "selected" && (
                          <p>
                            Open the business profile to arrange the order
                            directly.
                          </p>
                        )}
                        {["quoted", "open"].includes(state) && (
                          <button
                            disabled={busy}
                            className={secondary}
                            onClick={() => run(() => decide(r, "close"))}
                          >
                            Close this request
                          </button>
                        )}
                      </div>
                    );
                  })}
                </article>
              ))}
              <p className="text-sm">
                Showing the latest 100 requests. Sign out on shared devices.
              </p>
            </>
          )}
        </section>
      </div>
    </>
  );
}
