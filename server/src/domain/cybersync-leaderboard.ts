/** Live + seed blend rules for CyberSync monthly leaderboard. */

/**
 * How many of the Top 6 seats come from real exam writers.
 * Every real writer can take a Top 6 seat by score; remaining seats stay seed campus leaders.
 */
export function realSlotsInTop6(realCount: number): number {
  const n = Math.max(0, Math.floor(Number(realCount) || 0));
  return Math.min(6, n);
}

export function calendarMonthKey(d = new Date()): string {
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

export function sameUtcCalendarMonth(a: Date, b: Date): boolean {
  return a.getUTCFullYear() === b.getUTCFullYear() && a.getUTCMonth() === b.getUTCMonth();
}

export const LEADERBOARD_HOW_IT_WORKS = {
  summary:
    "Places are decided by cohort exam score this month. As more students write, ranks reshuffle live. Top 6 prefers real writers and fills any open seats with seed campus leaders. Final month results lock when the exam window closes.",
  rules: [
    "One write per calendar month — if two cohorts are open, pick only one.",
    "A cohort exam typically opens in the two months before that cohort starts (example: October cohort → write in August or September).",
    "Scores tallied for the month: if someone new tops the board tomorrow, they take #1 and everyone else shifts.",
    "Until month end, Top 6 prefers real writers by score; leftover Top 6 seats stay campus demo leaders from TG + AP private colleges.",
    "At month end the published Top 6 and full board become that cohort’s official result.",
  ],
  formula:
    "Top 6: real exam writers fill seats by score first (up to 6). Any open Top 6 seats stay seed campus leaders. Full board ranks everyone by score after that.",
};
