// Sri Lanka has one time zone, UTC+05:30, with no daylight saving.
const offset = 5.5 * 60 * 60 * 1000;

/** A date and time typed by a customer, read as Sri Lanka time. Rejects dates such as 31 February. */
export function colomboDateTime(date: string, time: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return null;
  const clock = new Date(`${date}T${time}:00Z`);
  if (Number.isNaN(clock.getTime()) || clock.toISOString().slice(0, 16) !== `${date}T${time}`) return null;
  return new Date(clock.getTime() - offset);
}

/** YYYY-MM-DD in Sri Lanka. */
export function colomboDay(value: Date | string | number): string {
  return new Date(new Date(value).getTime() + offset).toISOString().slice(0, 10);
}

const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Colombo', weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', hourCycle: 'h12' });
function read(value: Date | string) {
  const found: Record<string, string> = {};
  for (const part of parts.formatToParts(new Date(value))) found[part.type] = part.value;
  return found;
}
/** "Sat 9 Jan" */
export function formatColomboDay(value: Date | string) {
  const p = read(value);
  return `${p.weekday} ${p.day} ${p.month}`;
}
/** "7:00 PM" */
export function formatColomboTime(value: Date | string) {
  const p = read(value);
  return `${p.hour === '0' ? '12' : p.hour}:${p.minute} ${p.dayPeriod.replace(/\./g, '').toUpperCase()}`;
}
/** "Sat 9 Jan, 7:00 PM" */
export function formatColomboDateTime(value: Date | string) {
  return `${formatColomboDay(value)}, ${formatColomboTime(value)}`;
}

/** The reason a requested time cannot be accepted, or null when it can. */
export function neededAtProblem(neededAt: Date, noticeHours: number, now = new Date()): string | null {
  if (neededAt.getTime() <= now.getTime()) return 'Choose a date and time in the future (Sri Lanka time).';
  if (neededAt.getTime() > now.getTime() + 365 * 86400000) return 'Choose a date within the next year.';
  if (neededAt.getTime() < now.getTime() + noticeHours * 3600000) return `This business needs at least ${noticeHours} hours’ notice. Choose a later time.`;
  return null;
}
