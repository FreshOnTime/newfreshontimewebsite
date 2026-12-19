import { publicMakerWhere } from './makers';

export function activePlacement(now = new Date()) {
  return { sponsoredFrom: { lte: now }, sponsoredUntil: { gt: now } };
}

export function sponsoredBusinesses(now = new Date()) {
  return { ...publicMakerWhere, ...activePlacement(now) };
}

export function sponsorshipDates(end: string | null, now = new Date()) {
  if (end === null) return { sponsoredFrom: null, sponsoredUntil: null };
  const until = new Date(end);
  if (!Number.isFinite(until.getTime()) || until <= now) return null;
  return { sponsoredFrom: now, sponsoredUntil: until };
}
