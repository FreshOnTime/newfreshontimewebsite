import { NextRequest } from "next/server";
import { sign } from "jsonwebtoken";
import { GET, PATCH } from "@/app/api/admin/market-prices/route";
import prisma from "@/lib/prisma";
import { publishedPrices } from "@/lib/marketPriceQueries";
jest.mock("next/server", () => jest.requireActual("next/server"));
jest.mock("@/lib/prisma", () => ({
  __esModule: true,
  default: {
    user: { findUnique: jest.fn() },
    marketPriceReport: { updateMany: jest.fn() },
    marketPriceObservation: { findMany: jest.fn() },
  },
}));
const url = "https://freshpick.lk/api/admin/market-prices";
const id = "d3b8aa85-5616-49da-8542-614dcf7a24a4";
function review(body: object) {
  const token = sign(
    { userId: "a", role: "admin", type: "access" },
    process.env.JWT_SECRET!,
  );
  return PATCH(
    new NextRequest(url, {
      method: "PATCH",
      headers: {
        origin: "https://freshpick.lk",
        host: "freshpick.lk",
        cookie: "accessToken=" + token,
      },
      body: JSON.stringify({ id, ...body }),
    }),
  );
}
test("editorial transitions require authorization and explicit approval", async () => {
  expect((await GET(new NextRequest(url))).status).toBe(401);
  const users = prisma.user.findUnique as jest.Mock;
  users.mockResolvedValue({ id: "a", role: "customer" });
  expect(
    (await review({ action: "publish", sourceConfirmed: true })).status,
  ).toBe(403);
  users.mockResolvedValue({ id: "a", role: "admin" });
  expect((await review({ action: "publish" })).status).toBe(400);
  const write = prisma.marketPriceReport.updateMany as jest.Mock;
  expect(write).not.toHaveBeenCalled();
  write.mockResolvedValueOnce({ count: 1 }).mockResolvedValueOnce({ count: 0 });
  expect(
    (await review({ action: "publish", sourceConfirmed: true })).status,
  ).toBe(200);
  expect(write.mock.calls[0][0].where).toEqual({
    id,
    publishedAt: null,
    withdrawnAt: null,
  });
  expect(
    (await review({ action: "withdraw", reason: "Incorrect source date" }))
      .status,
  ).toBe(409);
  expect(write.mock.calls[1][0].where).toEqual({
    id,
    publishedAt: { not: null },
    withdrawnAt: null,
  });
});
test("public data excludes drafts and withdrawals", async () => {
  await publishedPrices(200, "rice");
  expect(prisma.marketPriceObservation.findMany).toHaveBeenCalledWith(
    expect.objectContaining({
      where: {
        commodity: "rice",
        report: { publishedAt: { not: null }, withdrawnAt: null },
      },
    }),
  );
});
