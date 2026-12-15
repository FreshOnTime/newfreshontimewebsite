import { NextRequest } from "next/server";
import { POST } from "@/app/api/suppliers/profile-assist/route";
import { approvedGrowthSupplier } from "@/lib/growthAccess";
jest.mock("next/server", () => jest.requireActual("next/server"));
jest.mock("@/lib/auth", () => ({
  requireAuth:
    (handler: (req: NextRequest) => Promise<Response>) => (req: NextRequest) =>
      handler(
        Object.assign(req, { user: { role: "supplier", userId: "fixture" } }),
      ),
}));
jest.mock("@/lib/growthAccess", () => ({
  approvedGrowthSupplier: jest.fn(),
  growthReply: (body: unknown, status = 200) => Response.json(body, { status }),
}));
jest.mock("@/lib/middleware/adminAuth", () => ({
  validateOrigin: () => true,
  checkRateLimit: () => true,
}));
const facts = {
  type: "bakery",
  specialties: ["bread-pastries"],
  fulfilment: "Pickup",
};
const send = (body: object) =>
  POST(
    new NextRequest("http://localhost/api/suppliers/profile-assist", {
      method: "POST",
      body: JSON.stringify(body),
    }),
    {},
  );
const config = {
  FRESHPICK_AI_MENU_URL: "https://ai.example.invalid",
  FRESHPICK_AI_MENU_KEY: "test-only",
  FRESHPICK_AI_MENU_MODEL: "test",
};
const env = process.env;
const original = global.fetch;
const provider = jest.fn();
beforeEach(() => {
  jest.clearAllMocks();
  process.env = { ...env, ...config };
  global.fetch = provider;
  (approvedGrowthSupplier as jest.Mock).mockResolvedValue({
    name: "private business name",
  });
});
afterEach(() => {
  global.fetch = original;
  process.env = env;
});
test("no provider request without valid approval, consent and configuration", async () => {
  expect((await send({ facts, consent: false })).status).toBe(400);
  expect((await send({ facts, consent: true, email: "private" })).status).toBe(
    400,
  );
  (approvedGrowthSupplier as jest.Mock).mockResolvedValue(null);
  expect((await send({ facts, consent: true })).status).toBe(403);
  delete process.env.FRESHPICK_AI_MENU_KEY;
  expect((await send({ facts, consent: true })).status).toBe(503);
  expect(provider).not.toHaveBeenCalled();
});
test("only the public taxonomy reaches the provider and the draft stays unsaved", async () => {
  const bio = "We bake bread and pastries. Ask us about pickup.";
  provider.mockResolvedValueOnce(
    Response.json({
      choices: [{ message: { content: JSON.stringify({ bio }) } }],
    }),
  );
  expect(await (await send({ facts, consent: true })).json()).toEqual({ bio });
  const body = JSON.parse(provider.mock.calls[0][1].body);
  expect(JSON.parse(body.messages[1].content)).toEqual({
    category: "Bakery",
    offerings: ["Bread & pastries"],
    fulfilment: "Pickup",
  });
  expect(JSON.stringify(body)).not.toContain("private");
});
test("provider failures do not leak details", async () => {
  provider.mockRejectedValueOnce(Error("secret-token"));
  const response = await send({ facts, consent: true });
  expect(response.status).toBe(502);
  expect(await response.text()).not.toContain("secret-token");
});
