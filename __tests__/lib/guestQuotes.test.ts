import { cutoff, guestAction } from "@/lib/guestQuotes";
import { matchFilter } from "@/lib/guestQuoteService";
import { isExpiredAuthEmail } from "@/lib/emailQueueHealth";
const sample = {
  action: "send",
  kind: "bulk",
  specialty: "bread-pastries",
  town: "Galle",
  inboxId: "abc",
  batchId: "a9e270f2-5b37-4329-9984-e12154c31d4d",
  title: "Bread rolls",
  requirement: "Individually wrapped",
  quantity: 120,
  budget: null,
  date: "2027-01-15",
  consent: true,
  supplierIds: ["first", "second"],
};
test("bulk quantities and Sri Lanka cutoffs", () => {
  expect(guestAction.safeParse(sample).success).toBe(true);
  expect(cutoff("2027-01-15").toISOString()).toBe("2027-01-15T18:29:59.000Z");
});
test.each([
  { supplierIds: [] },
  { supplierIds: ["a", "a"] },
  { supplierIds: ["a", "b", "c", "d", "e", "f"] },
  { quantity: 0 },
  { consent: false },
  { requirement: "go to https://example.org" },
  { date: "2026-02-31" },
  { budget: -1 },
  { requirement: "email me at me@example.com" },
  { userId: "owner" },
])("reject unsafe or inconsistent requests %j", (patch) =>
  expect(guestAction.safeParse({ ...sample, ...patch }).success).toBe(false),
);
test("catering filter retains public contact and active owner requirements", () => {
  const filter = matchFilter({
    kind: "catering",
    town: "Galle",
    specialty: null,
  });
  expect(filter).toMatchObject({
    makerPublished: true,
    status: "active",
    applicationStatus: "approved",
    products: { some: { role: "supplier", isBanned: false } },
  });
  expect(filter.OR?.length).toBeGreaterThan(0);
  expect(filter.AND).toContainEqual({
    makerTown: { equals: "Galle", mode: "insensitive" },
  });
  expect(filter.AND).toContainEqual({
    OR: [
      { businessType: "caterer" },
      { businessSpecialties: { has: "event-catering" } },
    ],
  });
});
test("verification expires even while waiting in the queue", () => {
  expect(
    isExpiredAuthEmail(
      "FreshPick guest quote code",
      new Date(0),
      new Date(600000),
    ),
  ).toBe(true);
  expect(
    guestAction.safeParse({
      action: "code",
      email: "guest@example.org",
      website: "bot",
    }).success,
  ).toBe(false);
});
