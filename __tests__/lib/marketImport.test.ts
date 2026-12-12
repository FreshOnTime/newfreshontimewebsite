import { parseSheet, columns } from "../../lib/marketImport";
test("preserves quoted fields and rejects shifted columns", () => {
  expect(
    parseSheet(columns + '\n2020-01-01,test,"a,b",place,retail,kg,1')[0]
      .variety,
  ).toBe("a,b");
  expect(() => parseSheet(columns + "\nmissing")).toThrow();
});
import { reviewFlags } from "../../lib/marketImport";
test("flags large changes only for comparable rows", () => {
  const a = {
    commodity: "fixture",
    variety: "test",
    market: "test",
    unit: "kg",
    basis: "retail" as const,
    priceLkr: "1",
    observedOn: "2024-02-01",
  };
  const b = { ...a, priceLkr: "2", observedOn: "2024-02-02" };
  expect(reviewFlags([b, a])).toHaveLength(1);
  expect(reviewFlags([a, { ...b, unit: "g" }])).toHaveLength(0);
});
