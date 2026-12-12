"use client";
import { useRef, useState } from "react";
import { trackAcquisition } from "@/lib/acquisitionAnalytics";
import { perUnit, sellingPrice, type Unit } from "@/lib/foodMath";
const money = (n: number) =>
  Number.isFinite(n)
    ? "LKR " +
      n.toLocaleString("en-LK", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })
    : "Check inputs";
const blank = { name: "", cost: "", size: "1", unit: "kg" as Unit, used: "1" };
export default function Worksheet({
  prices,
}: {
  prices: { label: string; unit: Unit; cost: string }[];
}) {
  const [rows, set] = useState([{ ...blank }, { ...blank }]);
  const [settings, update] = useState({
    people: "1",
    packaging: "0",
    overhead: "0",
    margin: "0",
  });
  const tracked = useRef(false);
  const values = rows.map((r) =>
    r.cost && +r.cost >= 0 && +r.size > 0 && +r.used > 0
      ? (+r.cost * +r.used) / +r.size
      : NaN,
  );
  const total = values.reduce((a, b) => a + b, 0);
  const valid =
    Object.values(settings).every((v) => v !== "" && +v >= 0) &&
    Number.isInteger(+settings.people) &&
    +settings.people > 0;
  const cost = total + Number(settings.packaging) + Number(settings.overhead);
  const price = valid ? sellingPrice(cost, +settings.margin) : null;
  return (
    <div
      onChangeCapture={() => {
        if (!tracked.current) {
          tracked.current = true;
          trackAcquisition("calculator_used");
        }
      }}
      className="space-y-5 [&_input]:w-full [&_select]:w-full [&_input]:border [&_select]:border [&_input]:rounded-lg [&_input]:p-2 [&_select]:p-2 [&_button]:underline"
    >
      <h2>Compare packs and cost a recipe</h2>
      <p>
        Enter each pack’s full price and size, then the amount used in the same
        unit. Compare the price per kg, litre or item only for similar products.
        Remove alternatives before adding up a basket.
      </p>
      {rows.map((r, i) => {
        const edit = (patch: Partial<typeof blank>) =>
          set(rows.map((v, j) => (j === i ? { ...v, ...patch } : v)));
        const unit = r.cost ? perUnit(+r.cost, +r.size, r.unit) : null;
        return (
          <fieldset key={i} className="border-t py-3 space-y-3">
            <legend>Item {i + 1}</legend>
            {prices.length > 0 && (
              <label>
                Copy a historical observation
                <select
                  value=""
                  onChange={(e) => {
                    if (e.target.value) {
                      const p = prices[+e.target.value];
                      edit({
                        ...blank,
                        name: p.label,
                        cost: p.cost,
                        unit: p.unit,
                      });
                    }
                  }}
                >
                  <option value="">Use my own numbers</option>
                  {prices.map((p, j) => (
                    <option key={j} value={j}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <label>
              Ingredient
              <input
                value={r.name}
                onChange={(e) => edit({ name: e.target.value })}
              />
            </label>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              {(["cost", "size", "used"] as const).map((k) => (
                <label key={k}>
                  {
                    {
                      cost: "Pack LKR",
                      size: "Pack size",
                      used: "Amount used",
                    }[k]
                  }
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={r[k]}
                    onChange={(e) => edit({ [k]: e.target.value })}
                  />
                </label>
              ))}
              <label>
                Unit
                <select
                  value={r.unit}
                  onChange={(e) => edit({ unit: e.target.value as Unit })}
                >
                  {["kg", "g", "l", "ml", "each"].map((u) => (
                    <option key={u}>{u}</option>
                  ))}
                </select>
              </label>
            </div>
            <div>
              {unit && (
                <span>
                  {money(unit.value)} / {unit.base} · Used{" "}
                  {money(values[i])}{" "}
                </span>
              )}
              {rows.length > 1 && (
                <button onClick={() => set(rows.filter((_, j) => j !== i))}>
                  Remove item {i + 1}
                </button>
              )}
            </div>
          </fieldset>
        );
      })}
      <button onClick={() => set([...rows, { ...blank }])}>
        Add ingredient
      </button>
      <p aria-live="polite">Recipe or basket total · {money(total)}</p>
      <h2>Weekly grocery budget and monthly estimate</h2>
      <p>
        For this estimate, use one person’s weekly quantities above. Multiply by
        household size and by 52 weeks divided by 12 months.
      </p>
      <label>
        People
        <input
          type="number"
          min="1"
          value={settings.people}
          onChange={(e) => update({ ...settings, people: e.target.value })}
        />
      </label>
      <p>
        {Number.isInteger(+settings.people) && +settings.people > 0 && (
          <>
            Weekly {money(total * +settings.people)} · Monthly{" "}
            {money((total * +settings.people * 52) / 12)}
          </>
        )}
      </p>
      <h2>What should I charge for one batch?</h2>
      <p>
        Use one batch in the recipe above. Divide ingredients, packaging and
        allocated overhead by one minus the target margin as a fraction.
        Excludes taxes and fees unless entered.
      </p>
      {(["packaging", "overhead", "margin"] as const).map((k) => (
        <label key={k} className="block">
          {
            {
              packaging: "Packaging LKR",
              overhead: "Overhead LKR",
              margin: "Target margin % (below 100)",
            }[k]
          }
          <input
            type="number"
            step="any"
            min="0"
            value={settings[k]}
            onChange={(e) => update({ ...settings, [k]: e.target.value })}
          />
        </label>
      ))}
      <p aria-live="polite">
        {price !== null && Number.isFinite(price)
          ? "Suggested price " +
            money(price) +
            " · Surplus after costs " +
            money(price - cost)
          : "Enter positive quantities, nonnegative costs and a valid margin."}
      </p>
    </div>
  );
}
