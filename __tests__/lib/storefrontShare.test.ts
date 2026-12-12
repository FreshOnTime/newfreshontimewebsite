import { shareTarget, menuEnquiry } from "@/lib/storefrontShare";
const item = { name: "Tea & cake", slug: "tea-cake" };
test("profile and menu shares point to the selected canonical destination", () => {
  const profile = shareTarget("Test", "/makers/test", false);
  const menu = shareTarget("Test", "/makers/test", true);
  expect(menu.url).toBe(profile.url + "/menu");
  expect(menu.caption).toContain(menu.url);
  expect(profile.caption).not.toContain("/menu");
});
test("prefers item WhatsApp and encodes item name and public URL", () => {
  const link = menuEnquiry({ makerWhatsApp: "+94770000001" }, "test", {
    ...item,
    contactWhatsApp: "+94770000002",
  });
  const url = new URL(link!.href);
  expect(url.pathname).toBe("/94770000002");
  expect(url.searchParams.get("text")).toContain("Tea & cake");
  expect(url.searchParams.get("text")).toContain("/makers/test/items/tea-cake");
});
test("only uses explicitly public contacts", () => {
  expect(
    menuEnquiry({ businessPublicEmail: "team@example.org" }, "test", item)
      ?.href,
  ).toMatch(/^mailto:/);
  expect(
    menuEnquiry({ businessPublicPhone: "+94770000001" }, "test", item)?.href,
  ).toMatch(/^tel:/);
  expect(menuEnquiry({ makerWhatsApp: "invalid" }, "test", item)).toBeNull();
});
