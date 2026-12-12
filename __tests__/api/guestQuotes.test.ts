import { NextRequest } from "next/server";
import { randomUUID } from "node:crypto";
import { GET, POST } from "@/app/api/growth/guest/route";
import { POST as business } from "@/app/api/growth/business/route";
import prisma from "@/lib/prisma";
import { signAccessToken } from "@/lib/jwt";
jest.mock("next/server", () => jest.requireActual("next/server"));
jest.mock("@/lib/services/emailOutboxService", () => ({
  processEmailOutbox: jest.fn().mockResolvedValue({ sent: 1 }),
}));
const host = "localhost:3000",
  origin = "http://" + host;
const request = (body: object, cookie = "", source = origin, path = "guest") =>
  new NextRequest(origin + "/api/growth/" + path, {
    method: "POST",
    headers: {
      host,
      origin: source,
      cookie,
      "content-type": "application/json",
    },
    body: JSON.stringify(body),
  });
test("guests need verification and same-origin requests", async () => {
  expect(
    (await POST(request({ action: "logout", inboxId: "demo" }))).status,
  ).toBe(401);
  expect((await POST(request({}, "", "https://example.org"))).status).toBe(403);
  expect(
    (
      await POST(
        request({ action: "code", email: "test@example.org", website: "spam" }),
      )
    ).status,
  ).toBe(400);
  expect(await (await GET(new NextRequest(origin))).json()).toEqual({
    inboxId: null,
  });
});
const integration = process.env.GUEST_QUOTE_DB_TEST === "1" ? test : test.skip;
integration(
  "guest verification, targeting, privacy, retry, supplier response and choice",
  async () => {
    const db = new URL(process.env.DATABASE_URL!);
    expect(["localhost", "127.0.0.1"]).toContain(db.hostname);
    expect(["/fp", "/freshpick_test"]).toContain(db.pathname);
    process.env.SENDGRID_API_KEY = "test-only";
    process.env.SENDGRID_FROM_EMAIL = "test@example.org";
    const key = randomUUID(),
      email = key + "@example.org";
    const suppliers: string[] = [],
      users: string[] = [];
    const criteria = {
      kind: "catering",
      town: "fixture-" + key,
      specialty: null,
    };
    try {
      for (let i = 0; i < 3; i++) {
        const s = await prisma.supplier.create({
          data: {
            name: "Quote test",
            contactName: "Private",
            phone: key + i,
            makerHandle: key + i,
            makerPublished: i !== 2,
            businessType: "caterer",
            makerTown: criteria.town,
            makerWhatsApp: "+94770000001",
          },
        });
        suppliers.push(s.id);
        const u = await prisma.user.create({
          data: { firstName: "Supplier", role: "supplier", supplierId: s.id },
        });
        users.push(u.id);
      }
      const match = await (
        await POST(request({ action: "match", ...criteria }))
      ).json();
      expect(match.matches).toHaveLength(2);
      expect(JSON.stringify(match)).not.toContain("Private");
      const sendCode = { action: "code", email, website: "" };
      const { challenge } = await (await POST(request(sendCode))).json();
      expect(challenge).toBeTruthy();
      expect((await POST(request(sendCode))).status).toBe(429);
      const message = await prisma.emailOutbox.findUniqueOrThrow({
        where: { dedupeKey: "quote-code:" + challenge },
      });
      const code = message.text!.match(/\d{6}/)![0];
      const verify = { action: "verify", code, challenge };
      expect((await POST(request({ ...verify, code: "000000" }))).status).toBe(
        400,
      );
      const success = await POST(request(verify));
      const cookie = success.headers.get("set-cookie")!.split(";")[0];
      expect(cookie).toMatch(/^fp_quote_session=/);
      expect((await POST(request(verify))).status).toBe(400);
      const read = async () =>
        await (
          await GET(new NextRequest(origin, { headers: { cookie } }))
        ).json();
      const { inboxId } = await read();
      const send = {
        ...criteria,
        action: "send",
        inboxId,
        supplierIds: suppliers.slice(0, 2),
        title: "Tea service",
        requirement: "Afternoon event",
        date: new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10),
        quantity: 12,
        budget: 10000,
        consent: true,
        batchId: randomUUID(),
      };
      const post = (body: object) => POST(request(body, cookie));
      expect((await post({ ...send, inboxId: "not-mine" })).status).toBe(401);
      expect((await post({ ...send, supplierIds: suppliers })).status).toBe(
        409,
      );
      expect((await post(send)).status).toBe(201);
      expect((await post(send)).status).toBe(200);
      const rows = await prisma.foodRequest.findMany({ where: { inboxId } });
      expect(rows).toHaveLength(2);
      expect(rows.every((r) => r.userId === null)).toBe(true);
      expect(
        await prisma.notification.count({
          where: { targetUserId: { in: users } },
        }),
      ).toBe(2);
      const row = rows.find((r) => r.supplierId === suppliers[0])!;
      const quote = (accountId: string) =>
        business(
          request(
            {
              action: "quote",
              accountId,
              requestId: row.id,
              version: row.updatedAt.toISOString(),
              amount: 8500,
              terms: "Collection only",
            },
            "accessToken=" +
              signAccessToken({ userId: accountId, role: "supplier" }),
            origin,
            "business",
          ),
          {},
        );
      expect((await quote(users[1])).status).toBe(409);
      expect((await quote(users[0])).status).toBe(200);
      expect(
        await prisma.emailOutbox.count({
          where: {
            recipient: email,
            subject: "A quotation is ready on FreshPick",
          },
        }),
      ).toBe(1);
      const inbox = await read();
      expect(JSON.stringify(inbox)).not.toContain(email);
      const quoted = inbox.requests.find(
        (r: { id: string }) => r.id === row.id,
      );
      const pick = {
        action: "select",
        inboxId,
        requestId: row.id,
        amount: 8500,
        version: quoted.updatedAt,
      };
      expect((await post({ ...pick, amount: 7000 })).status).toBe(409);
      expect((await post(pick)).status).toBe(200);
      expect(
        (await read()).requests.map((r: { status: string }) => r.status).sort(),
      ).toEqual(["closed", "selected"]);
      expect((await post({ action: "logout", inboxId })).status).toBe(200);
      expect((await read()).inboxId).toBeNull();
    } finally {
      await prisma.user.deleteMany({ where: { id: { in: users } } });
      await prisma.supplier.deleteMany({ where: { id: { in: suppliers } } });
      await prisma.quoteInbox.deleteMany({ where: { email } });
      await prisma.emailOutbox.deleteMany({ where: { recipient: email } });
      await prisma.$disconnect();
    }
  },
);
