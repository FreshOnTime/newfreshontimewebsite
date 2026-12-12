import { parseSheet, columns } from "../../lib/marketImport";
test("preserves quoted fields and rejects shifted columns", () => {
  expect(
    parseSheet(columns + '\n2020-01-01,test,"a,b",place,retail,kg,1')[0]
      .variety,
  ).toBe("a,b");
  expect(() => parseSheet(columns + "\nmissing")).toThrow();
});
