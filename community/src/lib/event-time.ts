/** Parse Syncpedia event `starts_at` display strings (and ISO) into a Date. */

const MONTHS: Record<string, number> = {
  jan: 0,
  feb: 1,
  mar: 2,
  apr: 3,
  may: 4,
  jun: 5,
  jul: 6,
  aug: 7,
  sep: 8,
  oct: 9,
  nov: 10,
  dec: 11,
};

/**
 * Supports strings like:
 * - "Wed, Jul 9 · 6:30 PM IST"
 * - "Sun, Jul 13 • 10:00 AM IST"
 * - "2026-08-16T12:30:00+05:30"
 *
 * Times without a timezone are treated as IST (UTC+5:30).
 */
export function parseEventStartsAt(raw: string, now = new Date()): Date | null {
  const s = String(raw ?? "").trim();
  if (!s) return null;

  if (/^\d{4}-\d{2}-\d{2}/.test(s)) {
    const t = Date.parse(s);
    return Number.isNaN(t) ? null : new Date(t);
  }

  const re =
    /(?:(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun)\w*,?\s+)?(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+(\d{1,2})(?:,?\s*(\d{4}))?(?:\s*[·•\-–|,]\s*|\s+)(\d{1,2}):(\d{2})\s*(AM|PM)?(?:\s*IST)?/i;
  const m = s.match(re);
  if (!m) return null;

  const month = MONTHS[m[1]!.slice(0, 3).toLowerCase()];
  if (month == null) return null;
  const day = Number(m[2]);
  const yearGiven = Boolean(m[3]);
  let year = m[3] ? Number(m[3]) : now.getFullYear();
  let hour = Number(m[4]);
  const minute = Number(m[5]);
  const ampm = m[6]?.toUpperCase();
  if (ampm === "PM" && hour < 12) hour += 12;
  if (ampm === "AM" && hour === 12) hour = 0;

  // Construct as IST wall-clock → UTC
  let utcMs = Date.UTC(year, month, day, hour, minute) - (5 * 60 + 30) * 60_000;
  let dt = new Date(utcMs);

  // No year in string and far in the past → likely meant next year (rolling copy).
  if (!yearGiven && dt.getTime() < now.getTime() - 90 * 86_400_000) {
    year += 1;
    utcMs = Date.UTC(year, month, day, hour, minute) - (5 * 60 + 30) * 60_000;
    dt = new Date(utcMs);
  }

  return Number.isNaN(dt.getTime()) ? null : dt;
}

export function isEventUpcoming(startsAt: string, now = new Date()): boolean {
  const d = parseEventStartsAt(startsAt, now);
  // Unparseable dates stay visible (admin free-text) rather than vanishing.
  if (!d) return true;
  return d.getTime() >= now.getTime();
}

export function isEventPast(startsAt: string, now = new Date()): boolean {
  return !isEventUpcoming(startsAt, now);
}

export function eventStartsAtMs(startsAt: string, now = new Date()): number {
  return parseEventStartsAt(startsAt, now)?.getTime() ?? Number.POSITIVE_INFINITY;
}

export function sortEventsByStartsAt<T extends { starts_at: string }>(rows: T[], now = new Date()): T[] {
  return [...rows].sort(
    (a, b) => eventStartsAtMs(a.starts_at, now) - eventStartsAtMs(b.starts_at, now),
  );
}
