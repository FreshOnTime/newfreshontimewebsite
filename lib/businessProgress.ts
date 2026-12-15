import { resolveMakerContacts } from "./makerContacts";

type ActivationProfile = Parameters<typeof resolveMakerContacts>[0] & {
  makerHandle: string | null;
  makerTown: string | null;
  makerPublished: boolean;
  products: { id: string }[];
};
export function activationStatus(p: ActivationProfile) {
  const blockers: string[] = [];
  if (!p.products.length) blockers.push("Link an active supplier account");
  if (!p.makerHandle) blockers.push("Choose a profile address");
  if (!Object.values(resolveMakerContacts(p)).some(Boolean))
    blockers.push("Add a valid public contact");
  if (!p.makerPublished) blockers.push("Publish the profile");
  return { blockers, missingTown: !p.makerTown?.trim() };
}

export type EnquiryStats = {
  received: number;
  quoted: number;
  selected: number;
};
export function percent(n: number, total: number) {
  return total > 0 ? Math.round((100 * n) / total) + "%" : "—";
}
type ReminderRow = {
  id: string;
  title: string;
  status: string;
  neededBy: string;
  businessLead?: { stage: string; followUpAt: string | null } | null;
};
const day = (d: Date) =>
  new Date(d.getTime() + 19800000).toISOString().slice(0, 10);
export function upcoming(rows: ReminderRow[], now: Date) {
  const today = day(now);
  return rows
    .flatMap((row) => {
      const lead = row.businessLead;
      if (lead && ["won", "lost"].includes(lead.stage)) return [];
      if (
        !["open", "quoted", "selected"].includes(row.status) ||
        new Date(row.neededBy) <= now
      )
        return [];
      const follow = lead?.followUpAt ? day(new Date(lead.followUpAt)) : null;
      const due = follow && follow <= today;
      if (!due && row.status !== "open" && !follow) return [];
      const deadline = day(new Date(row.neededBy));
      const date = follow && follow < deadline ? follow : deadline;
      const label = due
        ? follow < today
          ? "Overdue follow-up"
          : "Follow up today"
        : row.status === "open"
          ? "Awaiting quote"
          : date === deadline
            ? "Needed by"
            : "Upcoming follow-up";
      return [
        {
          id: row.id,
          title: row.title,
          date,
          label,
          priority: due ? 0 : row.status === "open" ? 1 : 2,
        },
      ];
    })
    .sort((a, b) => a.priority - b.priority || a.date.localeCompare(b.date));
}
