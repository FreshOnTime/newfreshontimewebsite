import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import prisma from "@/lib/prisma";
import { publicMakerWhere } from "@/lib/makers";
import { publicProspectWhere } from "@/lib/discovery";
import { validateOrigin } from "@/lib/middleware/adminAuth";
import { rateLimit } from "@/lib/utils/rateLimit";

const query = z
  .object({
    name: z
      .string()
      .trim()
      .min(2)
      .max(80)
      .regex(/[\p{L}\p{N}]/u),
  })
  .strict();
const respond = (body: object, status = 200) =>
  NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
export async function POST(req: NextRequest) {
  if (!validateOrigin(req)) return respond({ error: "Invalid origin." }, 403);
  const limited = await rateLimit(req);
  if (limited) return limited;
  const parsed = query.safeParse(await req.json().catch(() => null));
  if (!parsed.success)
    return respond(
      { error: "Enter a business name of 2 to 80 characters." },
      400,
    );
  const name = {
    contains: parsed.data.name.replace(/[\\%_]/g, "\\$&"),
    mode: "insensitive" as const,
  };
  const orderBy = [{ name: "asc" as const }, { id: "asc" as const }];
  try {
    const [owners, places] = await Promise.all([
      prisma.supplier.findMany({
        where: { ...publicMakerWhere, name },
        select: { name: true, makerTown: true, makerHandle: true },
        orderBy,
        take: 5,
      }),
      prisma.discoveryProspect.findMany({
        where: {
          ...publicProspectWhere,
          name,
          canonicalSupplierId: null,
          claims: { none: { status: "verified" } },
        },
        select: { id: true, name: true, area: true },
        orderBy,
        take: 5,
      }),
    ]);
    return respond({
      results: [
        ...owners.map((o) => ({
          name: o.name,
          area: o.makerTown,
          href: "/makers/" + encodeURIComponent(o.makerHandle!),
          claim: false,
        })),
        ...places.map((p) => ({
          name: p.name,
          area: p.area,
          href: "/claims?prospect=" + encodeURIComponent(p.id),
          claim: true,
        })),
      ],
    });
  } catch {
    return respond(
      {
        error: "Listing search is unavailable. Try again or contact FreshPick.",
      },
      503,
    );
  }
}
