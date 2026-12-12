"use client";
import { useState, useEffect } from "react";
import { authenticatedApiFetch } from "@/lib/api/authenticated-fetch";
import { columns, parseSheet, indexes, reviewFlags } from "@/lib/marketImport";
import type { PriceReportInput } from "@/lib/marketPrices";
type Summary = {
  id: string;
  provider: string;
  reportDate: string;
  publishedAt: string | null;
  withdrawnAt: string | null;
};
type Detail = Summary & {
  sourceUrl: string;
  observations: PriceReportInput["observations"];
  withdrawalReason: string | null;
  importedBy: string;
  reviewedBy: string | null;
};
async function request(path: string, method = "GET", body?: unknown) {
  const res = await authenticatedApiFetch("/api/admin/market-prices" + path, {
    method,
    cache: "no-store",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok)
    throw Error(
      [
        data.error || "Request failed",
        data.issues?.[0]?.path.join("."),
        data.issues?.[0]?.message,
      ]
        .filter(Boolean)
        .join(" · "),
    );
  return data;
}
export default function Desk() {
  const [rows, setRows] = useState<Summary[]>([]),
    [active, setActive] = useState<Detail>(),
    [page, setPage] = useState(1),
    [revision, refresh] = useState(0),
    [message, notify] = useState(""),
    [busy, lock] = useState(false);
  useEffect(() => {
    let current = true;
    request("?page=" + page)
      .then((d) => {
        if (current) setRows(d.reports);
      })
      .catch((e) => {
        if (current) notify(e.message);
      });
    return () => {
      current = false;
    };
  }, [page, revision]);
  async function run(work: () => Promise<void>) {
    lock(true);
    notify("");
    try {
      await work();
    } catch (e) {
      notify(e instanceof Error ? e.message : "Request failed. Retry.");
    } finally {
      lock(false);
    }
  }
  async function inspect(id: string) {
    setActive((await request("?id=" + id)).report);
  }
  return (
    <div className="space-y-6 p-6 [&_button]:rounded [&_button]:border [&_button]:px-3 [&_button]:py-2 [&_input]:border [&_input]:p-2">
      <h1 className="text-2xl font-semibold">Market intelligence</h1>
      <p>
        Find the original report{" "}
        {Object.entries(indexes).map(([key, url]) => (
          <a
            className="ml-3 underline"
            key={key}
            href={url}
            target="_blank"
            rel="noreferrer"
          >
            {key}
          </a>
        ))}
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          void run(async () => {
            const { csv, ...meta } = Object.fromEntries(f);
            const d = await request("", "POST", {
              ...meta,
              observations: parseSheet(String(csv)),
            });
            setPage(1);
            refresh((n) => n + 1);
            await inspect(d.id);
            notify(d.duplicate ? "Existing report opened" : "Draft saved");
          });
        }}
      >
        <fieldset disabled={busy} className="grid gap-3">
          <legend className="font-semibold">
            Import a reviewed transcription
          </legend>
          <label>
            Provider{" "}
            <select name="provider">
              {Object.keys(indexes).map((k) => (
                <option key={k}>{k}</option>
              ))}
            </select>
          </label>
          <label>
            Report date <input required type="date" name="reportDate" />
          </label>
          <label>
            Direct report URL{" "}
            <input required type="url" name="sourceUrl" className="w-full" />
          </label>
          <label>
            CSV with header · retail or wholesale · ISO dates
            <textarea
              className="w-full border p-3 font-mono"
              rows={5}
              name="csv"
              required
              defaultValue={columns + "\n"}
            />
          </label>
          <button>Save unpublished draft</button>
        </fieldset>
      </form>
      <p role="status">{busy ? "Working…" : message}</p>
      <fieldset disabled={busy} className="flex flex-wrap gap-2">
        <button disabled={page === 1} onClick={() => setPage(page - 1)}>
          Previous
        </button>
        {rows.map((r) => (
          <button key={r.id} onClick={() => run(() => inspect(r.id))}>
            {r.provider} {r.reportDate.slice(0, 10)} ·{" "}
            {r.withdrawnAt
              ? "Withdrawn"
              : r.publishedAt
                ? "Published"
                : "Draft"}{" "}
            · {r.id.slice(0, 6)}
          </button>
        ))}
        <button disabled={rows.length < 20} onClick={() => setPage(page + 1)}>
          Next
        </button>
        <button onClick={() => refresh((n) => n + 1)}>Reload</button>
      </fieldset>
      {active && (
        <section key={active.id} className="space-y-3">
          <h2>
            <a
              className="underline"
              href={active.sourceUrl}
              target="_blank"
              rel="noreferrer"
            >
              {active.provider} · {active.reportDate.slice(0, 10)} · Check
              source
            </a>
          </h2>
          <p>
            Imported by {active.importedBy} · Reviewer{" "}
            {active.reviewedBy || "pending"}
          </p>
          {reviewFlags(active.observations).map((flag) => (
            <p className="text-amber-900" key={flag}>
              Verify change of at least 50% within this report · {flag}
            </p>
          ))}
          <div className="overflow-auto">
            <table className="w-full text-left">
              <thead>
                <tr>
                  {columns.split(",").map((k) => (
                    <th key={k}>{k}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {active.observations.map((o, i) => (
                  <tr key={i}>
                    {[
                      o.observedOn.slice(0, 10),
                      o.commodity,
                      o.variety,
                      o.market,
                      o.basis,
                      o.unit,
                      o.priceLkr,
                    ].map((v, j) => (
                      <td className="p-2" key={j}>
                        {v}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {active.withdrawnAt ? (
            <p>Withdrawn · {active.withdrawalReason}</p>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget);
                void run(async () => {
                  await request("", "PATCH", {
                    id: active.id,
                    ...(active.publishedAt
                      ? { action: "withdraw", reason: f.get("reason") }
                      : {
                          action: "publish",
                          sourceConfirmed: f.has("verified"),
                        }),
                  });
                  refresh((n) => n + 1);
                  await inspect(active.id);
                  notify("Review saved");
                });
              }}
            >
              {active.publishedAt ? (
                <label>
                  Withdrawal reason{" "}
                  <input name="reason" required minLength={10} />
                </label>
              ) : (
                <label>
                  <input type="checkbox" required name="verified" /> I verified
                  each row, source and permission for publication and CSV
                  redistribution.{" "}
                </label>
              )}
              <button disabled={busy}>
                {active.publishedAt ? "Withdraw" : "Publish"}
              </button>
            </form>
          )}
        </section>
      )}
    </div>
  );
}
