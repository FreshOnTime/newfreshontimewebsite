"use client";
import { useState } from "react";
import { change } from "@/lib/foodMath";
type Point = { date: string; value: number; url: string };
export default function Trend({ points }: { points: Point[] }) {
  const [count, set] = useState(12);
  const shown = points.slice(0, count);
  const max = Math.max(...shown.map((p) => p.value));
  return (
    <>
      <p>
        7-day change {change(points, 7) ?? "unavailable"} · 30-day change{" "}
        {change(points, 30) ?? "unavailable"}
      </p>
      <label>
        Observations{" "}
        <select value={count} onChange={(e) => set(+e.target.value)}>
          <option>12</option>
          <option>30</option>
          <option>200</option>
        </select>
      </label>
      <table className="w-full text-left">
        <thead>
          <tr>
            <th>Date and source</th>
            <th>LKR</th>
            <th>Relative price</th>
          </tr>
        </thead>
        <tbody>
          {shown.map((p) => (
            <tr key={p.date}>
              <th scope="row">
                <a href={p.url}>{p.date}</a>
              </th>
              <td>{p.value.toFixed(2)}</td>
              <td>
                <div
                  className="h-3 bg-green-700"
                  style={{ width: (100 * p.value) / max + "%" }}
                />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
