import { readPreview, suggestHandle } from "@/lib/businessPreview";
test("suggests editable handles within API limits", () => {
  expect(suggestHandle("Jo’s Café & Bakery")).toBe("jos-cafe-bakery");
  expect(suggestHandle("අ")).toBe("");
  expect(suggestHandle("a".repeat(49) + " b")).toHaveLength(49);
});
test("only carries name and town for the preview window", () => {
  const raw = JSON.stringify({
    name: " Sample ",
    town: "Town",
    phone: "private",
    created: 100,
  });
  expect(readPreview(raw, 110)).toEqual({ name: "Sample", town: "Town" });
  for (const input of ["bad", null, "{}"])
    expect(readPreview(input, 120)).toBeNull();
  expect(readPreview(raw, 1800101)).toBeNull();
  expect(readPreview(raw, 50)).toBeNull();
});
