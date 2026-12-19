import { notificationEmail } from './services/emailLayout';
import {
  createHash,
  createHmac,
  randomBytes,
  randomInt,
  randomUUID,
} from "node:crypto";
import { Prisma } from "@prisma/client";
import prisma from "./prisma";
import { publicMakerWhere } from "./makers";
import { resolveMakerContacts } from "./makerContacts";
import { activeRequestWhere, validNeededBy } from "./growthPlatform";
import { cutoff, type Criteria, type guestAction } from "./guestQuotes";
import type { z } from "zod";
import { sendEmail } from "./services/mailService";
import { absoluteUrl } from "./config/site";
import { specialtyLabel } from "./businessSpecialties";
type Action = z.infer<typeof guestAction>;
type Tx = Prisma.TransactionClient;
export const isolation = {
  isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
};
export const sessionTime = 86400;
export const digest = (token: string) =>
  createHash("sha256").update(token).digest("hex");
function proof(challenge: string, code: string) {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw Error("Missing application key");
  return createHmac("sha256", secret)
    .update("guest-quote:" + challenge + ":" + code)
    .digest("hex");
}
export const subject = "FreshPick guest quote code";
export async function issueCode(email: string) {
  const challenge = randomUUID(),
    code = String(randomInt(100000, 1000000)),
    now = Date.now();
  return prisma.$transaction(async (tx) => {
    const current = await tx.quoteInbox.findUnique({
      where: { email },
      select: { issuedAt: true },
    });
    if (current && now - current.issuedAt.getTime() < 60000) return null;
    const since = new Date(now - 3600000);
    if (
      (await tx.emailOutbox.count({
        where: { recipient: email, subject, createdAt: { gte: since } },
      })) >= 5
    )
      return null;
    // Drop abandoned verification attempts without touching inboxes with requests.
    await tx.quoteInbox.deleteMany({
      where: {
        issuedAt: { lt: new Date(now - 86400000) },
        requests: { none: {} },
        OR: [{ sessionUntil: null }, { sessionUntil: { lt: new Date(now) } }],
      },
    });
    const fields = {
      challenge,
      verifier: proof(challenge, code),
      expiresAt: new Date(now + 600000),
      issuedAt: new Date(now),
      attempts: 0,
    };
    await tx.quoteInbox.upsert({
      where: { email },
      create: { email, ...fields },
      update: fields,
    });
    const message =
      "Your FreshPick quote inbox code is " +
      code +
      ". It expires in 10 minutes. Ignore this email if you did not request it.";
    const mail = await sendEmail(
      email,
      subject,
      notificationEmail(subject, "Your quote inbox code", message),
      message,
      { tx, dedupeKey: "quote-code:" + challenge },
    );
    return { challenge, mailId: mail.id };
  }, isolation);
}
export async function verifyCode(challenge: string, code: string) {
  const token = randomBytes(32).toString("hex");
  const where = {
    challenge,
    expiresAt: { gt: new Date() },
    attempts: { lt: 5 },
  };
  const changed = await prisma.quoteInbox.updateMany({
    where: { ...where, verifier: proof(challenge, code) },
    data: {
      challenge: null,
      verifier: null,
      expiresAt: null,
      sessionHash: digest(token),
      sessionUntil: new Date(Date.now() + sessionTime * 1000),
    },
  });
  if (changed.count === 1) return token;
  await prisma.quoteInbox.updateMany({
    where,
    data: { attempts: { increment: 1 } },
  });
  return null;
}
export function session(token: string) {
  return prisma.quoteInbox.findFirst({
    where: { sessionHash: digest(token), sessionUntil: { gt: new Date() } },
    select: { id: true, email: true },
  });
}
export function matchFilter(c: Criteria): Prisma.SupplierWhereInput {
  const conditions: Prisma.SupplierWhereInput[] = [];
  if (c.direct) conditions.push({ id: c.direct });
  if (c.town)
    conditions.push({ makerTown: { equals: c.town, mode: "insensitive" } });
  if (c.specialty)
    conditions.push({ businessSpecialties: { has: c.specialty } });
  if (c.kind === "catering")
    conditions.push({
      OR: [
        { businessType: "caterer" },
        { businessSpecialties: { has: "event-catering" } },
      ],
    });
  return {
    ...publicMakerWhere,
    AND: conditions,
    products: { some: { role: "supplier", isBanned: false } },
  };
}
export async function matches(db: Tx, c: Criteria, ids?: string[]) {
  const rows = await db.supplier.findMany({
    where: { AND: [matchFilter(c), ...(ids ? [{ id: { in: ids } }] : [])] },
    select: {
      id: true,
      name: true,
      makerHandle: true,
      makerTown: true,
      businessType: true,
      businessSpecialties: true,
      makerWhatsApp: true,
      businessPublicEmail: true,
      businessPublicPhone: true,
      businessWebsite: true,
      businessInstagram: true,
      businessFacebook: true,
      businessTikTok: true,
    },
    orderBy: [{ name: "asc" }, { id: "asc" }],
    take: 51,
  });
  return rows
    .filter((r) => Object.values(resolveMakerContacts(r)).some(Boolean))
    .map(
      ({
        id,
        name,
        makerHandle,
        makerTown,
        businessType,
        businessSpecialties,
      }) => ({
        id,
        name,
        makerHandle,
        makerTown,
        businessType,
        businessSpecialties,
      }),
    );
}
async function notify(tx: Tx, ids: string[], selected = false) {
  const owners = await tx.user.findMany({
    where: { supplierId: { in: ids }, role: "supplier", isBanned: false },
    select: { id: true },
  });
  if (owners.length)
    await tx.notification.createMany({
      data: owners.map((u) => ({
        targetUserId: u.id,
        title: selected ? "Guest selected your quote" : "New quotation request",
        message: selected
          ? "A guest shortlisted your quote. This is not a confirmed order."
          : "Review the request and respond in Growth & trade studio.",
        link: "/profile/growth#customer-requests",
      })),
    });
}
export async function sendBatch(
  inbox: { id: string; email: string },
  d: Extract<Action, { action: "send" }>,
) {
  const neededBy = cutoff(d.date);
  if (!validNeededBy(neededBy.toISOString())) return "date";
  return prisma.$transaction(async (tx) => {
    const previous = await tx.foodRequest.count({
      where: { inboxId: inbox.id, batchId: d.batchId },
    });
    if (previous) return "duplicate";
    const ids = d.supplierIds;
    if ((await matches(tx, d, ids)).length !== ids.length) return "unavailable";
    const email = { equals: inbox.email, mode: "insensitive" as const };
    const blocked = await tx.user.findFirst({
      where: { email, OR: [{ isBanned: true }, { supplierId: { in: ids } }] },
      select: { id: true },
    });
    if (
      blocked ||
      (await tx.supplier.findFirst({
        where: {
          id: { in: ids },
          OR: [{ email }, { businessPublicEmail: email }],
        },
        select: { id: true },
      }))
    )
      return "unavailable";
    const active = await tx.foodRequest.count({
      where: { inboxId: inbox.id, ...activeRequestWhere(new Date()) },
    });
    const recent = await tx.foodRequest.count({
      where: {
        inboxId: inbox.id,
        createdAt: { gte: new Date(Date.now() - 86400000) },
      },
    });
    if (active + ids.length > 15 || recent + ids.length > 20) return "limit";
    const requirement =
      [
        d.kind === "catering"
          ? "Catering"
          : d.kind === "bulk"
            ? "Bulk order"
            : "Custom request",
        d.town,
        d.specialty && specialtyLabel(d.specialty),
      ]
        .filter(Boolean)
        .join(" · ") +
      "\n" +
      d.requirement;
    await tx.foodRequest.createMany({
      data: ids.map((supplierId) => ({
        inboxId: inbox.id,
        batchId: d.batchId,
        supplierId,
        kind: "custom",
        title: d.title,
        quantity: d.quantity,
        budget: d.budget,
        neededBy,
        requirement,
      })),
    });
    await notify(tx, ids);
    return "sent";
  }, isolation);
}
export async function decide(
  d: Extract<Action, { action: "close" | "select" }>,
) {
  return prisma.$transaction(async (tx) => {
    const where = {
      id: d.requestId,
      inboxId: d.inboxId,
      updatedAt: new Date(d.version),
    };
    if (d.action === "close")
      return (
        (
          await tx.foodRequest.updateMany({
            where: { ...where, status: { in: ["open", "quoted"] } },
            data: { status: "closed" },
          })
        ).count === 1
      );
    const row = await tx.foodRequest.findFirst({
      where: {
        ...where,
        status: "quoted",
        quoteAmount: d.amount,
        neededBy: { gt: new Date() },
        supplier: publicMakerWhere,
      },
      select: { supplierId: true, batchId: true },
    });
    if (!row?.batchId) return false;
    const batch = { inboxId: d.inboxId, batchId: row.batchId };
    if (await tx.foodRequest.count({ where: { ...batch, status: "selected" } }))
      return false;
    if (
      !(
        await tx.foodRequest.updateMany({
          where: { ...where, status: "quoted" },
          data: { status: "selected" },
        })
      ).count
    )
      return false;
    await tx.foodRequest.updateMany({
      where: { ...batch, status: { in: ["open", "quoted"] } },
      data: { status: "closed" },
    });
    await notify(tx, [row.supplierId], true);
    return true;
  }, isolation);
}
export async function guestRows(inboxId: string) {
  const rows = await prisma.foodRequest.findMany({
    where: { inboxId },
    select: {
      id: true,
      batchId: true,
      title: true,
      requirement: true,
      quantity: true,
      budget: true,
      neededBy: true,
      status: true,
      updatedAt: true,
      quoteAmount: true,
      quoteTerms: true,
      supplierId: true,
    },
    orderBy: [{ createdAt: "desc" }, { id: "asc" }],
    take: 100,
  });
  const suppliers = await prisma.supplier.findMany({
    where: { ...publicMakerWhere, id: { in: rows.map((r) => r.supplierId) } },
    select: { id: true, name: true, makerHandle: true },
  });
  const byId = new Map(suppliers.map((s) => [s.id, s]));
  return rows.map(({ supplierId, ...row }) => ({
    ...row,
    supplier: byId.get(supplierId) ?? null,
  }));
}
export async function quoteAlert(tx: Tx, requestId: string) {
  const row = await tx.foodRequest.findUnique({
    where: { id: requestId },
    select: { inbox: { select: { email: true } } },
  });
  if (!row?.inbox) return;
  const url = absoluteUrl("/requests/guest");
  return sendEmail(
    row.inbox.email,
    "A quotation is ready on FreshPick",
    notificationEmail("A quotation is ready on FreshPick", "Your quote is ready",
      "A business has responded. Verify your email if prompted to read the quotation.",
      { label: "Open your private quote inbox", url }),
    "A business has responded. Check your quotes at " + url,
    { tx, dedupeKey: "guest-quote:" + requestId },
  );
}
