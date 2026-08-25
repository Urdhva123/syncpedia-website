/** CyberSync domain helpers — privacy, cycle status, college ranking. */

export type CycleStatus =
  | "REGISTRATION_OPEN"
  | "EXAM_LIVE"
  | "EXAM_CLOSED"
  | "RESULTS_LIVE"
  | "COHORT_APPLICATIONS_OPEN"
  | "COHORT_STARTING_SOON"
  | "COHORT_IN_PROGRESS"
  | "CAPSTONE_WEEK"
  | "INTERNSHIP_SELECTION";

export const CYCLE_STATUS_LABEL: Record<CycleStatus, string> = {
  REGISTRATION_OPEN: "Registration open",
  EXAM_LIVE: "Exam live",
  EXAM_CLOSED: "Exam closed",
  RESULTS_LIVE: "Results live",
  COHORT_APPLICATIONS_OPEN: "Cohort applications open",
  COHORT_STARTING_SOON: "Cohort starting soon",
  COHORT_IN_PROGRESS: "Cohort in progress",
  CAPSTONE_WEEK: "Capstone week",
  INTERNSHIP_SELECTION: "Internship selection",
};

export type CollegeRankingWeights = {
  topScore: number;
  average: number;
  participants: number;
  participantCap: number;
};

export const DEFAULT_COLLEGE_WEIGHTS: CollegeRankingWeights = {
  topScore: 0.5,
  average: 0.3,
  participants: 0.2,
  participantCap: 200,
};

export function maskDisplayName(fullName: string): string {
  const parts = String(fullName || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (!parts.length) return "Student";
  const mask = (w: string) => {
    const ch = w[0]?.toUpperCase() || "?";
    return `${ch}***`;
  };
  if (parts.length === 1) return mask(parts[0]);
  return `${mask(parts[0])} ${mask(parts[parts.length - 1])}`;
}

export function slugify(input: string): string {
  return String(input || "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export function monthSlug(year: number, month: number): string {
  return `${year}-${String(month).padStart(2, "0")}`;
}

export function monthLabel(year: number, month: number): string {
  const d = new Date(Date.UTC(year, month - 1, 1));
  return d.toLocaleString("en-IN", { month: "long", year: "numeric", timeZone: "UTC" });
}

/**
 * Cohort codes: 2.4 → 2.12 → 3.1 → 3.12 → 4.1 …
 * Anchor: August 2026 = 2.4 (not 1.1).
 */
export function cohortCodeForMonth(year: number, month: number): {
  major: number;
  minor: number;
  code: string;
  title: string;
} {
  const y = Math.floor(Number(year) || 2026);
  const m = Math.min(12, Math.max(1, Math.floor(Number(month) || 1)));
  const anchorYear = 2026;
  const anchorMonth = 8; // August
  const anchorSlot = (2 - 1) * 12 + 4; // 2.4 → slot 16
  const delta = y * 12 + m - (anchorYear * 12 + anchorMonth);
  const slot = anchorSlot + delta;
  const safeSlot = Math.max(1, slot);
  const major = Math.floor((safeSlot - 1) / 12) + 1;
  const minor = ((safeSlot - 1) % 12) + 1;
  return {
    major,
    minor,
    code: `${major}.${minor}`,
    title: `COHORT ${major}.${minor}`,
  };
}

export function scholarshipForRank(rank: number): string {
  if (rank >= 1 && rank <= 3) return "100%";
  if (rank >= 4 && rank <= 6) return "50%";
  return "";
}

export type CycleDates = {
  statusOverride?: string;
  registrationStartsAt: string;
  examStartsAt: string;
  examEndsAt: string;
  resultsAt: string;
  leaderboardAt: string;
  cohortApplyStartsAt: string;
  cohortStartsAt: string;
  capstoneAt: string;
  internshipAt: string;
};

export function resolveCycleStatus(c: CycleDates, now = new Date()): CycleStatus {
  const override = String(c.statusOverride || "").trim().toUpperCase();
  if (override && override in CYCLE_STATUS_LABEL) return override as CycleStatus;

  const t = now.getTime();
  const at = (iso: string) => new Date(iso).getTime();

  if (t < at(c.registrationStartsAt)) return "REGISTRATION_OPEN";
  if (t < at(c.examStartsAt)) return "REGISTRATION_OPEN";
  if (t < at(c.examEndsAt)) return "EXAM_LIVE";
  if (t < at(c.resultsAt)) return "EXAM_CLOSED";
  if (t < at(c.cohortApplyStartsAt)) return "RESULTS_LIVE";
  if (t < at(c.cohortStartsAt)) return "COHORT_APPLICATIONS_OPEN";
  if (t < at(c.capstoneAt)) return "COHORT_IN_PROGRESS";
  if (t < at(c.internshipAt)) return "CAPSTONE_WEEK";
  return "INTERNSHIP_SELECTION";
}

export function collegeRankingScore(
  input: { topScore: number; averageScore: number; participants: number },
  weights: CollegeRankingWeights = DEFAULT_COLLEGE_WEIGHTS,
): number {
  const part = Math.min(input.participants, weights.participantCap) / weights.participantCap;
  return (
    input.topScore * weights.topScore +
    input.averageScore * weights.average +
    part * 100 * weights.participants
  );
}

export function shuffleInPlace<T>(arr: T[]): T[] {
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function percentileRank(scoresDesc: number[], score: number): number {
  if (!scoresDesc.length) return 0;
  const beat = scoresDesc.filter((s) => s < score).length;
  return Math.round((beat / scoresDesc.length) * 1000) / 10;
}
