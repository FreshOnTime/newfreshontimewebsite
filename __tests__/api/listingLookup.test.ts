import { NextRequest } from "next/server";
import { POST } from "@/app/api/discovery/listing-lookup/route";
import prisma from "@/lib/prisma";
import {
  businessGuides,
  findGuide,
  guidePath,
  signupPath,
} from "@/lib/businessGuides";
import { selectableBusinessTypes } from "@/lib/businessTypes";
import { makerDestinations } from "@/lib/makerDestinations";
import { isPublicSitemapPath } from "@/lib/sitemapPaths";

jest.mock("next/server", () => jest.requireActual("next/server"));
jest.mock("@/lib/prisma", () => ({
  __esModule: true,
  default: {
    supplier: { findMany: jest.fn() },
    discoveryProspect: { findMany: jest.fn() },
  },
}));
const origin = "http://localhost:3000";
const lookup = (name: string, source = origin) =>
  POST(
    new NextRequest(origin + "/api/discovery/listing-lookup", {
      method: "POST",
      headers: { origin: source, host: "localhost:3000" },
      body: JSON.stringify({ name }),
    }),
  );
test("each industry has a canonical page and a valid onboarding category", () => {
  const paths = businessGuides.map(guidePath);
  expect(new Set(paths).size).toEqual(paths.length);
  expect(findGuide("unknown")).toBeUndefined();
  expect(businessGuides.map((g) => g.type).sort()).toEqual(
    selectableBusinessTypes.filter((t) => t !== "other").sort(),
  );
  for (const g of businessGuides) {
    expect(isPublicSitemapPath(guidePath(g))).toBe(true);
    expect(makerDestinations.map((d) => d[0])).toContain(guidePath(g));
    expect(signupPath(g)).toBe("/join?type=" + g.type);
  }
});
test("rejects invalid, wildcard-only and cross-site queries", async () => {
  for (const n of ["a", "  ", "%__", "a".repeat(81)])
    expect((await lookup(n)).status).toBe(400);
  expect((await lookup("Test", "https://other.invalid")).status).toBe(403);
  expect(prisma.supplier.findMany).not.toHaveBeenCalled();
});
test("separates public profiles and unclaimed cleared listings without exposing private fields", async () => {
  (prisma.supplier.findMany as jest.Mock).mockResolvedValue([
    {
      name: "Bakery",
      makerHandle: "our-shop",
      makerTown: "Galle",
      phone: "private",
    },
  ]);
  (prisma.discoveryProspect.findMany as jest.Mock).mockResolvedValue([
    { name: "Cafe", area: "Kandy", id: "local-1", reviewNotes: "private" },
  ]);
  const result = await lookup("Test%");
  expect(result.headers.get("cache-control")).toContain("no-store");
  expect((await result.json()).results).toEqual([
    { name: "Bakery", area: "Galle", href: "/makers/our-shop", claim: false },
    {
      name: "Cafe",
      area: "Kandy",
      href: "/claims?prospect=local-1",
      claim: true,
    },
  ]);
  expect(prisma.supplier.findMany).toHaveBeenCalledWith(
    expect.objectContaining({
      where: expect.objectContaining({
        makerPublished: true,
        status: "active",
        applicationStatus: "approved",
        name: { contains: "Test\\%", mode: "insensitive" },
      }),
    }),
  );
  expect(prisma.discoveryProspect.findMany).toHaveBeenCalledWith(
    expect.objectContaining({
      where: expect.objectContaining({
        reviewStatus: "approved",
        permissionStatus: "cleared",
        canonicalSupplierId: null,
        claims: { none: { status: "verified" } },
      }),
    }),
  );
});
test("a failed lookup is never mistaken for an empty directory", async () => {
  (prisma.supplier.findMany as jest.Mock).mockRejectedValue(Error("db"));
  expect((await lookup("test")).status).toBe(503);
});
