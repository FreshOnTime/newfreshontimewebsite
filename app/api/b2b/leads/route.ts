import { notificationEmail } from '@/lib/services/emailLayout';
import { NextResponse } from "next/server";
import { z } from "zod";
import prisma from "@/lib/prisma";
import { isRateLimited, makeKey } from "@/lib/middleware/rateLimiter";
import { sendEmail } from "@/lib/services/mailService";

const leadSchema = z.object({
  organizationName: z.string().trim().min(2).max(200),
  contactName: z.string().trim().min(2).max(200),
  email: z.string().trim().email().max(320),
  phone: z.string().trim().min(6).max(40),
  requirement: z.string().trim().max(3000).optional().default(""),
});

export async function POST(request: Request) {
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'unknown';
  if (isRateLimited(makeKey('partnership-lead', ip), 5, 600000)) return NextResponse.json({ ok: false, error: 'Too many applications from this connection. Please try again in a few minutes.' }, { status: 429 });
  try {
    const lead = leadSchema.parse(await request.json());
    const savedLead = await prisma.businessLead.create({ data: lead });

    const recipient = process.env.B2B_INQUIRY_EMAIL || "hello@freshpick.lk";
    const details = [
      ["Organisation", lead.organizationName],
      ["Contact", lead.contactName],
      ["Email", lead.email],
      ["Phone", lead.phone],
      ["Partnership details", lead.requirement || "Not provided"],
    ].map(([label, value]) => `${label}: ${value}`).join("\n");
    const subject = `New FreshPick partnership application: ${lead.organizationName}`;
    await sendEmail(
      recipient, subject, notificationEmail(subject, "New partnership application", details), details
    ).catch((error) => {
      console.error("[Partnership applications] Notification email failed:", error);
    });

    return NextResponse.json({ ok: true, leadId: savedLead.id }, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ ok: false, error: "Please complete the required fields with valid details." }, { status: 400 });
    }
    console.error("[Partnership applications] Failed to create lead:", error);
    return NextResponse.json({ ok: false, error: "Unable to submit your application. Please try again." }, { status: 500 });
  }
}
