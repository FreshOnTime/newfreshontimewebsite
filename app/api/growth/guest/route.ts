import { RateLimiterMemory } from "rate-limiter-flexible";
import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import prisma from "@/lib/prisma";
import { guestAction } from "@/lib/guestQuotes";
import {
  session,
  sessionTime,
  matches,
  guestRows,
  issueCode,
  verifyCode,
  decide,
  sendBatch,
  digest,
} from "@/lib/guestQuoteService";
import { validateOrigin } from "@/lib/middleware/adminAuth";
import { rateLimit } from "@/lib/utils/rateLimit";
import { processEmailOutbox } from "@/lib/services/emailOutboxService";
const sends = new RateLimiterMemory({ points: 8, duration: 900 });
const key = "fp_quote_session";
const reply = (data: unknown, status = 200) =>
  NextResponse.json(data, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
const fail = (error: string, status = 400) => reply({ error }, status);
const expired = () =>
  fail("Verify your email again to open your quote inbox.", 401);
const unavailable = () =>
  fail("Quote service temporarily unavailable. Please try again.", 503);
function cookie(req: NextRequest, token: string) {
  const response = reply({ ok: true });
  response.cookies.set(key, token, {
    httpOnly: true,
    secure: req.nextUrl.protocol === "https:" || process.env.VERCEL === "1",
    sameSite: "strict",
    maxAge: token ? sessionTime : 0,
    path: "/api/growth/guest",
  });
  return response;
}
export async function GET(req: NextRequest) {
  const token = req.cookies.get(key)?.value;
  if (!token) return reply({ inboxId: null });
  try {
    const inbox = await session(token);
    return inbox
      ? reply({ inboxId: inbox.id, requests: await guestRows(inbox.id) })
      : reply({ inboxId: null });
  } catch {
    return unavailable();
  }
}
export async function POST(req: NextRequest) {
  if (!validateOrigin(req)) return fail("Invalid origin.", 403);
  const limited = await rateLimit(req, "general");
  if (limited) return limited;
  if (Number(req.headers.get("content-length")) > 20000)
    return fail("Request too large.", 413);
  const result = guestAction.safeParse(await req.json().catch(() => null));
  if (!result.success)
    return fail(
      "Check the fields. Leave links and personal contact details out of the request.",
    );
  const d = result.data;
  try {
    if (d.action === "match") {
      const list = await matches(prisma, d);
      return reply({ matches: list.slice(0, 50), more: list.length > 50 });
    }
    if (d.action === "code") {
      if (
        !process.env.SENDGRID_API_KEY ||
        !process.env.SENDGRID_FROM_EMAIL ||
        !process.env.JWT_SECRET
      )
        return fail(
          "Email verification is unavailable. Use a public business contact instead.",
          503,
        );
      const ip =
        req.headers.get("x-real-ip") ||
        req.headers.get("x-forwarded-for")?.split(",")[0].trim() ||
        "unknown";
      try {
        await sends.consume(ip);
      } catch {
        return fail("Too many codes requested. Try later.", 429);
      }
      const limit = await rateLimit(req, "auth");
      if (limit) return limit;
      const queued = await issueCode(d.email);
      if (!queued)
        return fail(
          "Please wait at least a minute between codes. Maximum five per hour.",
          429,
        );
      await processEmailOutbox(1, queued.mailId).catch(() => null);
      return reply({ challenge: queued.challenge });
    }
    if (d.action === "verify") {
      const token = await verifyCode(d.challenge, d.code);
      return token
        ? cookie(req, token)
        : fail(
            "Incorrect or expired code. Request a new code after five attempts.",
            400,
          );
    }
    const token = req.cookies.get(key)?.value;
    if (!token) return expired();
    const inbox = await session(token);
    if (!inbox || inbox.id !== d.inboxId) return expired();
    if (d.action === "logout") {
      await prisma.quoteInbox.updateMany({
        where: { id: inbox.id, sessionHash: digest(token) },
        data: { sessionHash: null, sessionUntil: null },
      });
      return cookie(req, "");
    }
    if (d.action === "send") {
      const outcome = await sendBatch(inbox, d);
      if (outcome === "date")
        return fail("Choose a future date within one year.");
      if (outcome === "limit")
        return fail(
          "Request limit reached. Close old requests or try tomorrow.",
          429,
        );
      if (outcome === "unavailable")
        return fail(
          "A selected business is unavailable or linked to your email. Search again.",
          409,
        );
      return reply({ status: outcome }, outcome === "sent" ? 201 : 200);
    }
    return (await decide(d))
      ? reply({ ok: true })
      : fail("This quote changed or is unavailable. Refresh your inbox.", 409);
  } catch (e) {
    if (
      e instanceof Prisma.PrismaClientKnownRequestError &&
      ["P2034", "P2002"].includes(e.code)
    )
      return fail("Another update was made. Refresh and retry.", 409);
    return unavailable();
  }
}
