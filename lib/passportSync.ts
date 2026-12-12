import { z } from 'zod';
import { passportHref, type PassportEntry } from './foodPassport';

export const passportEntries = z
  .array(
    z
      .object({
        href: z.string().max(500).refine(passportHref),
        title: z.string().min(1).max(150),
        date: z.string().datetime(),
        note: z.string().max(300).optional(),
      })
      .strict(),
  )
  .max(200)
  .refine((entries) => new Set(entries.map((e) => e.href)).size === entries.length);
const accountId = z.string().min(1).max(120);
export const passportMutation = z.discriminatedUnion('action', [
  z
    .object({
      accountId,
      action: z.literal('save'),
      version: z.string().uuid().nullable(),
      entries: passportEntries,
    })
    .strict(),
  z.object({ accountId, action: z.literal('delete'), version: z.string().uuid() }).strict(),
]);

// Keep a note if only one copy has one. Never silently truncate a union.
export function combinePassports(device: PassportEntry[], account: PassportEntry[], preferDevice: boolean) {
  const merged = new Map<string, PassportEntry>();
  let conflicts = 0;
  for (const entry of preferDevice ? [...account, ...device] : [...device, ...account]) {
    const other = merged.get(entry.href);
    if (other?.note && entry.note && other.note !== entry.note) conflicts++;
    merged.set(entry.href, other?.note && !entry.note ? { ...entry, note: other.note } : entry);
  }
  return {
    entries: Array.from(merged.values()).sort((a, b) => Date.parse(b.date) - Date.parse(a.date)),
    conflicts,
  };
}
