import { z } from "zod";
import { id } from "./growthPlatform";
import { businessSpecialties } from "./businessSpecialties";
export const quoteKinds = ["catering", "bulk", "custom"] as const;
const criteria = z.object({
  kind: z.enum(quoteKinds),
  town: z.string().trim().max(100),
  specialty: z.enum(businessSpecialties).nullable(),
  direct: id.optional(),
});
const amount = z.number().int().positive().max(100000000);
const identity = { inboxId: id };
const plain = (max: number) =>
  z
    .string()
    .trim()
    .min(3)
    .max(max)
    .refine(
      (v) => !/(?:https?:\/\/|www\.|\S+@\S+|(?:\d[ -]?){9,})/i.test(v),
      "Leave links, phone numbers and email out of your request.",
    );
export const guestAction = z.discriminatedUnion("action", [
  criteria.extend({ action: z.literal("match") }).strict(),
  z
    .object({
      action: z.literal("code"),
      email: z.string().trim().toLowerCase().email().max(254),
      website: z.literal(""),
    })
    .strict(),
  z
    .object({
      action: z.literal("verify"),
      challenge: z.string().uuid(),
      code: z.string().regex(/^\d{6}$/),
    })
    .strict(),
  z.object({ action: z.literal("logout"), ...identity }).strict(),
  criteria
    .extend({
      action: z.literal("send"),
      ...identity,
      batchId: z.string().uuid(),
      supplierIds: z
        .array(id)
        .min(1)
        .max(5)
        .refine((ids) => new Set(ids).size === ids.length),
      title: plain(100),
      requirement: plain(1300),
      quantity: z.number().int().positive().max(100000),
      budget: amount.nullable(),
      date: z.string().date(),
      consent: z.literal(true),
    })
    .strict(),
  z
    .object({
      action: z.literal("select"),
      ...identity,
      requestId: id,
      amount,
      version: z.string().datetime(),
    })
    .strict(),
  z
    .object({
      action: z.literal("close"),
      ...identity,
      requestId: id,
      version: z.string().datetime(),
    })
    .strict(),
]);
export type Criteria = z.infer<typeof criteria>;
export function cutoff(date: string) {
  return new Date(date + "T23:59:59+05:30");
}
export type Match = {
  id: string;
  name: string;
  makerHandle: string | null;
  makerTown: string | null;
  businessType: string;
  businessSpecialties: string[];
};
export type GuestRow = {
  id: string;
  batchId: string | null;
  title: string;
  requirement: string;
  quantity: number;
  budget: number | null;
  neededBy: string;
  status: string;
  updatedAt: string;
  quoteAmount: number | null;
  quoteTerms: string | null;
  supplier: { name: string; makerHandle: string | null } | null;
};
export type GuestData = { inboxId: string; requests: GuestRow[] };
