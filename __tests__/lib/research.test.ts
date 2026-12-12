import { reportSchema, languages, editions } from "../../lib/research";
const copy = {
  title: "Test article",
  summary: "Summary ".repeat(10),
  analysis: "Analysis ".repeat(30),
  method: "Method ".repeat(8),
  limitations: "Limitations ".repeat(3),
  approved: true,
  reviewed: "2024-01-02",
};
const record = {
  slug: "example",
  start: "2024-01-01",
  end: "2024-01-02",
  sources: ["https://example.org"],
  en: copy,
};
test("only approved editions get reciprocal canonical alternates", () => {
  const report = reportSchema.parse({ ...record, si: copy });
  expect(editions(report).map((e) => e.path)).toEqual([
    "/research/example",
    "/research/example/si",
  ]);
  expect(Object.keys(languages(report))).toEqual(["en-LK", "si-LK"]);
  expect(
    reportSchema.safeParse({ ...record, ta: { ...copy, approved: false } })
      .success,
  ).toBe(false);
  expect(reportSchema.safeParse({ ...record, sources: [] }).success).toBe(
    false,
  );
});
