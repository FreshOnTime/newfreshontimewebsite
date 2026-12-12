import { performanceRows } from "../../lib/searchPerformance";
test("groups exact pairs and rejects impossible counts", () => {
  const header = "query,page,clicks,impressions\n",
    line = "rice,https://www.freshpick.lk/food-prices,1,3\n";
  expect(performanceRows(header + line + line)[0]).toMatchObject({
    clicks: 2,
    impressions: 6,
  });
  expect(() => performanceRows(header + line.replace("1,3", "4,1"))).toThrow();
});
