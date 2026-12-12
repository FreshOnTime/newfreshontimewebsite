"use client";
import { useState } from "react";
import { performanceRows } from "@/lib/searchPerformance";
export default function Performance() {
  const [rows, set] = useState<ReturnType<typeof performanceRows>>([]),
    [error, notify] = useState("");
  const clicks = rows.reduce((a, b) => a + b.clicks, 0),
    impressions = rows.reduce((a, b) => a + b.impressions, 0);
  const rate = (c: number, i: number) =>
    i ? ((100 * c) / i).toFixed(2) + "%" : "—";
  return (
    <section className="space-y-5 p-6">
      <h1 className="text-2xl font-semibold">Organic search</h1>
      <p>
        Use a single Search Console date range with both query and landing page
        dimensions. Counts cover uploaded rows only. The CSV stays in this tab.
      </p>
      <label>
        CSV · query,page,clicks,impressions (up to 10,000 rows)
        <input
          className="block py-4"
          type="file"
          accept=".csv"
          onChange={async (e) => {
            const file = e.target.files?.[0];
            notify("");
            set([]);
            if (!file) return;
            try {
              if (file.size > 3000000) throw Error("Limit files to 3 MB.");
              set(performanceRows(await file.text()));
            } catch (err) {
              notify(err instanceof Error ? err.message : "Invalid CSV");
            }
          }}
        />
      </label>
      <p role="alert">{error}</p>
      {rows.length > 0 && (
        <>
          <p>
            {clicks} clicks · {impressions} impressions ·{" "}
            {rate(clicks, impressions)} CTR
          </p>
          <div className="overflow-auto">
            <table className="w-full text-left [&_td]:p-2">
              <caption>Top 200 query and page pairs by impressions</caption>
              <thead>
                <tr>
                  {[
                    "Query",
                    "Landing page",
                    "Clicks",
                    "Impressions",
                    "CTR",
                  ].map((k) => (
                    <th key={k}>{k}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.slice(0, 200).map((r, i) => (
                  <tr key={i}>
                    <th scope="row">{r.query}</th>
                    <td>{r.page}</td>
                    <td>{r.clicks}</td>
                    <td>{r.impressions}</td>
                    <td>{rate(r.clicks, r.impressions)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}
