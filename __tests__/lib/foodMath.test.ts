import { perUnit, pricePath, sellingPrice, change } from "../../lib/foodMath";
test("pack conversion and margin boundaries", () => {
  expect(perUnit(10, 250, "ml")).toEqual({ value: 40, base: "l" });
  expect(perUnit(10, 500, "g")?.value).toBe(20);
  expect(sellingPrice(80, 20)).toBe(100);
  expect(sellingPrice(1, 100)).toBeNull();
});
test("no interpolation or collision with reserved paths", () => {
  expect(change([{ date: "2024-01-08", value: 2 }], 7)).toBeNull();
  expect(pricePath("markets")).toBeNull();
  expect(pricePath("red rice")).toBe("/food-prices/red-rice");
});
