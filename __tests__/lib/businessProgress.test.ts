import { activationStatus, percent, upcoming } from "@/lib/businessProgress";
import {
  profilePrompt,
  readIntroduction,
  localIntroduction,
} from "@/lib/profileAssistant";

test("distinguish required activation steps from optional town targeting", () => {
  const status = {
    makerHandle: null,
    makerTown: null,
    makerPublished: false,
    products: [],
    businessPublicPhone: "invalid",
  };
  expect(activationStatus(status).blockers).toHaveLength(4);
  const ready = {
    ...status,
    makerHandle: "tea",
    makerPublished: true,
    products: [{ id: "abc" }],
    businessPublicPhone: "+94770000001",
  };
  expect(activationStatus(ready)).toEqual({ blockers: [], missingTown: true });
  expect(
    activationStatus({ ...ready, businessPublicPhone: null }).blockers,
  ).toEqual(["Add a valid public contact"]);
});
test("rates use the corresponding denominator and distinguish absence of data from zero", () => {
  expect(percent(0, 0)).toBe("—");
  expect(percent(0, 3)).toBe("0%");
  expect(percent(2, 3)).toBe("67%");
});
test("follow-ups use Sri Lankan calendar dates, prioritize overdue items and skip completed work", () => {
  const now = new Date("2026-12-12T19:00:00Z");
  const row = {
    title: "Test",
    neededBy: "2026-12-22T00:00:00Z",
    status: "open",
    id: "open",
  };
  const followUpAt = "2026-12-13T03:30:00Z";
  const task = {
    ...row,
    id: "today",
    status: "quoted",
    businessLead: { stage: "contacted", followUpAt },
  };
  const rows = [
    row,
    task,
    {
      ...task,
      id: "late",
      businessLead: { stage: "new", followUpAt: "2026-12-12T02:30:00Z" },
    },
    {
      ...task,
      id: "next",
      businessLead: { stage: "new", followUpAt: "2026-12-16T02:30:00Z" },
    },
    { ...row, status: "closed" },
    { ...row, status: "quoted" },
    { ...row, neededBy: now.toISOString() },
    ...["lost", "won"].map((stage) => ({
      ...task,
      businessLead: { stage, followUpAt },
    })),
  ];
  expect(upcoming(rows, now).map((t) => [t.id, t.label])).toEqual([
    ["late", "Overdue follow-up"],
    ["today", "Follow up today"],
    ["open", "Awaiting quote"],
    ["next", "Upcoming follow-up"],
  ]);
});
test("profile assistant accepts only pre-defined fields and explicit AI consent", () => {
  const facts = {
    type: "cafe",
    specialties: ["tea-coffee"],
    fulfilment: "Pickup",
  };
  const data = profilePrompt.parse({ facts, consent: true });
  expect(localIntroduction(data.facts)).toContain("tea & coffee");
  expect(localIntroduction(data.facts)).toContain("pickup");
  for (const extra of [
    { phone: "private" },
    { specialties: ["email"] },
    { specialties: [] },
    { type: "unknown" },
    { fulfilment: "home address" },
  ]) {
    expect(
      profilePrompt.safeParse({ facts: { ...facts, ...extra }, consent: true })
        .success,
    ).toBe(false);
  }
  expect(profilePrompt.safeParse({ facts, consent: false }).success).toBe(
    false,
  );
});
test("reject malformed or unsupported AI drafts", () => {
  const bio = "We serve tea and coffee. Ask about pickup.";
  expect(readIntroduction(JSON.stringify({ bio }))).toBe(bio);
  for (const value of [
    "invalid",
    null,
    JSON.stringify({ bio, extra: true }),
    ...[
      "<b>Unsupported title</b>",
      "Our award-winning teas",
      "Call us at 123456789",
      "Certified organic tea",
      "https://example.org",
      "hello@example.org",
      "x".repeat(421),
    ].map((bio) => JSON.stringify({ bio })),
  ])
    expect(readIntroduction(value)).toBeNull();
});
