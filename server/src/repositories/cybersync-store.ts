/**
 * CyberSync persistence — JSON store (PostgreSQL/Prisma models ready in schema).
 * Leaderboard keeps TG/AP private-college seed rows and blends real exam writers live.
 */
import crypto from "node:crypto";
import { clean } from "../utils/clean.js";
import { CustomerSafeError } from "../utils/customer-safe-error.js";
import * as json from "./json-store.js";
import {
  collegeRankingScore,
  DEFAULT_COLLEGE_WEIGHTS,
  maskDisplayName,
  monthLabel,
  monthSlug,
  cohortCodeForMonth,
  percentileRank,
  resolveCycleStatus,
  scholarshipForRank,
  shuffleInPlace,
  slugify,
  type CollegeRankingWeights,
  type CycleStatus,
} from "../domain/cybersync.js";
import {
  calendarMonthKey,
  LEADERBOARD_HOW_IT_WORKS,
  realSlotsInTop6,
  sameUtcCalendarMonth,
} from "../domain/cybersync-leaderboard.js";
import { ensureSeedStudentsForCycle, SEED_STUDENTS_PER_CYCLE } from "./cybersync-seed.js";

/** Editable public copy for cyber.syncpedia.in (admin Site content). */
export type CsSiteContent = {
  heroKicker: string;
  heroTitleLine1: string;
  heroTitleEm: string;
  heroLead: string;
  heroPointsHeading: string;
  heroSupportExtra: string;
  heroTrainingNote: string;
  ctaLeaderboard: string;
  ctaApply: string;
  trustLine: string;
  resultsCardLabel: string;
  resultsWaitingText: string;
  partnerHeading: string;
  partnerCta: string;
  posterDemoLabel: string;
  posterRegisterLabel: string;
  posterApplyCta: string;
  posterSiteUrl: string;
  posterTitleSuffix: string;
  posterTicker: string;
  posterFeature1: string;
  posterFeature2: string;
  posterFeature3: string;
  posterFeature4: string;
  howTitle: string;
  howSubtitle: string;
  howSteps: string;
  howCta: string;
  leaderboardKicker: string;
  leaderboardTitle: string;
  leaderboardIntro: string;
  collegesKicker: string;
  collegesTitle: string;
  collegesIntro: string;
  challengeKicker: string;
  challengeTitle: string;
  challengeIntro: string;
  applyKicker: string;
  applyTitle: string;
  applyIntro: string;
};

export const DEFAULT_SITE_CONTENT: CsSiteContent = {
  heroKicker: "14-week professional cohort",
  heroTitleLine1: "100% Scholarship",
  heroTitleEm: "be in top 3",
  heroLead: [
    "Hands-on Cybersecurity & Ethical Hacking for students across Telangana and Andhra Pradesh.",
    "Take the monthly entrance exam, climb the live leaderboard, and unlock scholarships every cohort.",
    "Train with labs, a team capstone, and an internship track for top teams.",
  ].join("\n\n"),
  heroPointsHeading: "Scholarships",
  heroSupportExtra: [
    "Monthly entrance exam & leaderboard",
    ":: Open to Telangana & Andhra Pradesh colleges",
    ":: Ranks update live on the CyberSync leaderboard",
    "1–3 · 100% scholarship every cohort",
    ":: Full scholarship for the 14-week professional CyberSync program",
    ":: Priority for team projects, mentors, and internship shortlist",
    "4–6 · 50% scholarship every cohort",
    ":: Scholarship support refreshed with every monthly exam",
    ":: Same labs, mentors, and real-time scenario training as top ranks",
  ].join("\n"),
  heroTrainingNote: [
    "After selection, you join 3.5 months of training.",
    "In that training we divide people into a few teams of 2–3. Each team gets tasks, projects, and real-time scenario teaching.",
  ].join("\n\n"),
  ctaLeaderboard: "View Leaderboard",
  ctaApply: "Apply for test",
  trustLine: "14 weeks · 3 modules · team capstone · internship track",
  resultsCardLabel: "Exam results",
  resultsWaitingText: "Waiting for scores",
  partnerHeading: "Bring the cohort to your campus",
  partnerCta: "Partner with CyberSync",
  posterDemoLabel: "Free 1:1 demo registration",
  posterRegisterLabel: "Register now",
  posterApplyCta: "Apply for cohort",
  posterSiteUrl: "cyber.syncpedia.in",
  posterTitleSuffix: "Registration starts!",
  posterTicker: "",
  posterFeature1: "Hands-on cybersecurity training",
  posterFeature2: "Real-world projects & labs",
  posterFeature3: "Learn from industry mentors",
  posterFeature4: "Build your cybersecurity career",
  howTitle: "How CyberSync works",
  howSubtitle: "One cycle every month. Challenge → rank → scholarship → cohort → team → internship opportunity.",
  howSteps: [
    "College visit / discovery",
    "Monthly cybersecurity entrance exam",
    "Score + individual leaderboard",
    "College leaderboard",
    "Scholarship (Top 6)",
    "Next 14-week CyberSync cohort",
    "3-person team",
    "Final capstone",
    "Top 2 teams → direct internship opportunity",
  ].join("\n"),
  howCta: "Take the Challenge",
  leaderboardKicker: "Telangana + Andhra Pradesh",
  leaderboardTitle: "Cohort exam leaderboard",
  leaderboardIntro:
    "Individual ranks, college board, and past cohort results. Top 6 scholarships refresh with each monthly exam.",
  collegesKicker: "Telangana + Andhra Pradesh · ranked campuses",
  collegesTitle: "College ranks",
  collegesIntro: "Top ranked colleges by exam participation and scholarships this month.",
  challengeKicker: "Monthly challenge",
  challengeTitle: "Monthly cybersecurity challenge",
  challengeIntro:
    "Register with your college details. Scores are calculated server-side. Correct answers are not shown while the exam window is live. Fields marked * are required.",
  applyKicker: "Cohort application",
  applyTitle: "Apply for the next cohort",
  applyIntro: "Fill in your details to join the cohort track. Fields marked * are required.",
};

const FILE = "cybersync.json";

export type CsCycle = {
  id: string;
  slug: string;
  label: string;
  month: number;
  year: number;
  statusOverride: string;
  registrationStartsAt: string;
  examStartsAt: string;
  examEndsAt: string;
  resultsAt: string;
  leaderboardAt: string;
  cohortApplyStartsAt: string;
  cohortStartsAt: string;
  capstoneAt: string;
  internshipAt: string;
  /** Shown on public home card, e.g. "14 weeks". */
  durationLabel?: string;
  /** Poster / cohort page: e.g. "COHORT 2" */
  cohortBannerTitle?: string;
  /** Poster end-date code: e.g. "2.4" then 2.5…2.12 → 3.1 */
  cohortBannerCode?: string;
  /** Registration deadline shown on cohort poster. */
  registrationEndsAt?: string;
  published: boolean;
  createdAt: string;
  updatedAt: string;
};

export type CsCollege = {
  id: string;
  slug: string;
  name: string;
  university: string;
  city: string;
  state: string;
  website: string;
  officialEmail: string;
  adminName: string;
  status: "PENDING" | "VERIFIED" | "SUSPENDED";
  /** Extra search strings (short names / acronyms), e.g. "SRGEC", "SR Gudlavalleru". */
  aliases?: string[];
  createdAt: string;
  updatedAt: string;
};

export type CsStudent = {
  id: string;
  publicId: string;
  name: string;
  email: string;
  phone: string;
  collegeId: string;
  degree: string;
  branch: string;
  year: string;
  city: string;
  state: string;
  campusCode: string;
  publicVisible: boolean;
  sessionToken: string;
  /** Demo campus leaders (TG/AP private colleges). Blended with real writers. */
  isSeed?: boolean;
  createdAt: string;
  updatedAt: string;
};

export type CsQuestion = {
  id: string;
  category: string;
  difficulty: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  marks: number;
  explanation: string;
  examMonth: string;
  status: string;
  createdAt: string;
};

export type CsAttempt = {
  id: string;
  cycleId: string;
  studentId: string;
  questionIds: string[];
  optionOrders: number[][];
  answers: Record<string, number>;
  marked: string[];
  startedAt: string;
  submittedAt?: string;
  durationSec: number;
  status: string;
  score?: number;
  ipHash: string;
};

export type CsResult = {
  id: string;
  cycleId: string;
  studentId: string;
  collegeId: string;
  score: number;
  maxScore: number;
  percentile: number;
  durationSec: number;
  submittedAt: string;
};

export type CsSnapshot = {
  id: string;
  cycleId: string;
  monthSlug: string;
  publishedAt: string;
  status: string;
};

export type CsStudentRank = {
  id: string;
  snapshotId: string;
  cycleId: string;
  rank: number;
  studentId: string;
  collegeId: string;
  score: number;
  percentile: number;
  scholarship: string;
  status: string;
};

export type CsCollegeRank = {
  id: string;
  snapshotId: string;
  cycleId: string;
  rank: number;
  collegeId: string;
  participants: number;
  averageScore: number;
  topScore: number;
  top10: number;
  top50: number;
  scholarshipWinners: number;
  rankingScore: number;
};

export type CsDb = {
  cycles: CsCycle[];
  colleges: CsCollege[];
  students: CsStudent[];
  questions: CsQuestion[];
  attempts: CsAttempt[];
  results: CsResult[];
  snapshots: CsSnapshot[];
  studentRankings: CsStudentRank[];
  collegeRankings: CsCollegeRank[];
  campusCodes: { id: string; collegeId: string; cycleId: string; code: string; active: boolean }[];
  collegeRequests: {
    id: string;
    collegeName: string;
    university: string;
    city: string;
    state: string;
    website: string;
    contactName: string;
    officialEmail: string;
    phone: string;
    status: string;
    createdAt: string;
  }[];
  auditLogs: { id: string; actor: string; action: string; entity: string; entityId: string; detail?: unknown; createdAt: string }[];
  settings: { collegeWeights: CollegeRankingWeights; siteContent?: Partial<CsSiteContent> };
};

function emptyDb(): CsDb {
  return {
    cycles: [],
    colleges: [],
    students: [],
    questions: [],
    attempts: [],
    results: [],
    snapshots: [],
    studentRankings: [],
    collegeRankings: [],
    campusCodes: [],
    collegeRequests: [],
    auditLogs: [],
    settings: { collegeWeights: { ...DEFAULT_COLLEGE_WEIGHTS } },
  };
}

function load(): CsDb {
  const db = json.readJson<CsDb>(FILE, emptyDb());
  db.cycles ||= [];
  db.colleges ||= [];
  db.students ||= [];
  db.questions ||= [];
  db.attempts ||= [];
  db.results ||= [];
  db.snapshots ||= [];
  db.studentRankings ||= [];
  db.collegeRankings ||= [];
  db.campusCodes ||= [];
  db.collegeRequests ||= [];
  db.auditLogs ||= [];
  db.settings ||= { collegeWeights: { ...DEFAULT_COLLEGE_WEIGHTS } };
  db.settings.collegeWeights ||= { ...DEFAULT_COLLEGE_WEIGHTS };
  db.settings.siteContent = { ...DEFAULT_SITE_CONTENT, ...(db.settings.siteContent || {}) };
  return db;
}

function save(db: CsDb) {
  json.writeJson(FILE, db);
}

function audit(db: CsDb, actor: string, action: string, entity: string, entityId = "", detail?: unknown) {
  db.auditLogs.unshift({
    id: json.newId(),
    actor,
    action,
    entity,
    entityId,
    detail,
    createdAt: new Date().toISOString(),
  });
  db.auditLogs = db.auditLogs.slice(0, 500);
}

function isoPlusDays(base: Date, days: number): string {
  return new Date(base.getTime() + days * 86400000).toISOString();
}

function applyCohortBanner(cycle: CsCycle) {
  const coded = cohortCodeForMonth(cycle.year, cycle.month);
  cycle.cohortBannerTitle = coded.title;
  cycle.cohortBannerCode = coded.code;
  return cycle;
}

/** Keep every published cycle on the 2.4 → 2.12 → 3.1 ladder. */
export function syncAllCohortBannerCodes() {
  const db = load();
  let changed = false;
  for (const cycle of db.cycles) {
    const coded = cohortCodeForMonth(cycle.year, cycle.month);
    if (cycle.cohortBannerTitle !== coded.title || cycle.cohortBannerCode !== coded.code) {
      cycle.cohortBannerTitle = coded.title;
      cycle.cohortBannerCode = coded.code;
      cycle.updatedAt = new Date().toISOString();
      changed = true;
    }
  }
  if (changed) save(db);
}

function calendarMonthEndIso(year: number, month: number): string {
  return new Date(Date.UTC(year, month, 0, 23, 59, 59)).toISOString();
}

/** Keep live cycle dates on the calendar month’s last day (poster / registration / exam close). */
function syncOpenCycleMonthEnd(cycle: CsCycle): boolean {
  if (String(cycle.statusOverride || "").trim()) return false;
  const monthEnd = calendarMonthEndIso(cycle.year, cycle.month);
  let changed = false;
  if (cycle.registrationEndsAt !== monthEnd) {
    cycle.registrationEndsAt = monthEnd;
    changed = true;
  }
  if (cycle.examEndsAt !== monthEnd) {
    cycle.examEndsAt = monthEnd;
    changed = true;
  }
  if (changed) cycle.updatedAt = new Date().toISOString();
  return changed;
}

/** Create current calendar month cycle if none exists (operational bootstrap). */
export function ensureCurrentCycle(): CsCycle {
  const db = load();
  const now = new Date();
  const year = now.getUTCFullYear();
  const month = now.getUTCMonth() + 1;
  const slug = monthSlug(year, month);
  let cycle = db.cycles.find((c) => c.slug === slug);
  if (cycle) {
    applyCohortBanner(cycle);
    syncOpenCycleMonthEnd(cycle);
    save(db);
    return cycle;
  }

  const coded = cohortCodeForMonth(year, month);
  const start = new Date(Date.UTC(year, month - 1, 1, 4, 0, 0));
  const monthEnd = new Date(Date.UTC(year, month, 0, 23, 59, 59));
  cycle = {
    id: json.newId(),
    slug,
    label: monthLabel(year, month),
    month,
    year,
    statusOverride: "",
    registrationStartsAt: start.toISOString(),
    examStartsAt: start.toISOString(),
    examEndsAt: monthEnd.toISOString(),
    resultsAt: isoPlusDays(monthEnd, 1),
    leaderboardAt: isoPlusDays(monthEnd, 1),
    cohortApplyStartsAt: isoPlusDays(monthEnd, 2),
    cohortStartsAt: isoPlusDays(monthEnd, 7),
    capstoneAt: isoPlusDays(monthEnd, 105),
    internshipAt: isoPlusDays(monthEnd, 112),
    durationLabel: "14 weeks",
    cohortBannerTitle: coded.title,
    cohortBannerCode: coded.code,
    registrationEndsAt: monthEnd.toISOString(),
    published: true,
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
  };
  db.cycles.unshift(cycle);
  if (!db.questions.length) {
    db.questions = sampleQuestions(slug);
  }
  audit(db, "system", "bootstrap_cycle", "cycle", cycle.id, { slug, code: coded.code });
  save(db);
  return cycle;
}

/** Previous calendar month cycle (for “last month Top 6”). */
function ensurePreviousCycle(): CsCycle {
  const now = new Date();
  const prev = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1));
  return ensureClosedCycle(prev.getUTCFullYear(), prev.getUTCMonth() + 1);
}

/** How many closed months to keep on Past cohort results (May/June/July when current is August). */
const PAST_COHORT_MONTHS = 3;

/** Create/publish a closed month cycle (RESULTS_LIVE) if missing. */
function ensureClosedCycle(year: number, month: number): CsCycle {
  const db = load();
  const slug = monthSlug(year, month);
  let cycle = db.cycles.find((c) => c.slug === slug);
  if (cycle) {
    if (!cycle.published || !String(cycle.statusOverride || "").trim()) {
      cycle.published = true;
      cycle.statusOverride = cycle.statusOverride || "RESULTS_LIVE";
      cycle.updatedAt = new Date().toISOString();
      save(db);
    }
    applyCohortBanner(cycle);
    save(db);
    return cycle;
  }
  const coded = cohortCodeForMonth(year, month);
  const start = new Date(Date.UTC(year, month - 1, 1, 4, 0, 0));
  const monthEnd = new Date(Date.UTC(year, month, 0, 23, 59, 59));
  const now = new Date();
  cycle = {
    id: json.newId(),
    slug,
    label: monthLabel(year, month),
    month,
    year,
    statusOverride: "RESULTS_LIVE",
    registrationStartsAt: start.toISOString(),
    examStartsAt: start.toISOString(),
    examEndsAt: monthEnd.toISOString(),
    resultsAt: isoPlusDays(monthEnd, 1),
    leaderboardAt: isoPlusDays(monthEnd, 1),
    cohortApplyStartsAt: isoPlusDays(monthEnd, 2),
    cohortStartsAt: isoPlusDays(monthEnd, 7),
    capstoneAt: isoPlusDays(monthEnd, 105),
    internshipAt: isoPlusDays(monthEnd, 112),
    durationLabel: "14 weeks",
    cohortBannerTitle: coded.title,
    cohortBannerCode: coded.code,
    registrationEndsAt: monthEnd.toISOString(),
    published: true,
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
  };
  db.cycles.push(cycle);
  audit(db, "system", "bootstrap_past_cycle", "cycle", cycle.id, { slug, code: coded.code });
  save(db);
  return cycle;
}

/** Last N closed calendar months (newest first). */
function ensurePastClosedCycles(count = PAST_COHORT_MONTHS): CsCycle[] {
  const now = new Date();
  const out: CsCycle[] = [];
  for (let ago = 1; ago <= count; ago += 1) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - ago, 1));
    out.push(ensureClosedCycle(d.getUTCFullYear(), d.getUTCMonth() + 1));
  }
  return out;
}

/**
 * Cohort exam windows: cohort month M is writable in M-2 and M-1
 * (e.g. October → August + September).
 */
function ensureUpcomingCohortWindows() {
  const db = load();
  const now = new Date();
  let changed = false;
  for (const offset of [1, 2]) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + offset, 1));
    const year = d.getUTCFullYear();
    const month = d.getUTCMonth() + 1;
    const slug = monthSlug(year, month);
    if (db.cycles.some((c) => c.slug === slug)) continue;
    const coded = cohortCodeForMonth(year, month);
    const examStart = new Date(Date.UTC(year, month - 3, 1, 4, 0, 0));
    const examEnd = new Date(Date.UTC(year, month - 1, 0, 23, 59, 59));
    const cohortStart = new Date(Date.UTC(year, month - 1, 1, 4, 0, 0));
    db.cycles.push({
      id: json.newId(),
      slug,
      label: monthLabel(year, month),
      month,
      year,
      statusOverride: "",
      registrationStartsAt: examStart.toISOString(),
      examStartsAt: examStart.toISOString(),
      examEndsAt: examEnd.toISOString(),
      resultsAt: isoPlusDays(examEnd, 1),
      leaderboardAt: isoPlusDays(examEnd, 1),
      cohortApplyStartsAt: isoPlusDays(examEnd, 2),
      cohortStartsAt: cohortStart.toISOString(),
      capstoneAt: isoPlusDays(cohortStart, 98),
      internshipAt: isoPlusDays(cohortStart, 105),
      durationLabel: "14 weeks",
      cohortBannerTitle: coded.title,
      cohortBannerCode: coded.code,
      registrationEndsAt: examEnd.toISOString(),
      published: true,
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
    });
    changed = true;
  }
  if (changed) save(db);
}

let seedingBoards = false;

/** Seed TG/AP private-college leaders (clustered by campus) for this + past months and publish snapshots. */
export function ensureLeaderboardAtmosphere() {
  if (seedingBoards) return;
  seedingBoards = true;
  try {
    const current = ensureCurrentCycle();
    const pastCycles = ensurePastClosedCycles(PAST_COHORT_MONTHS);
    ensureUpcomingCohortWindows();
    syncAllCohortBannerCodes();
    const db = load();
    const live = db.cycles.find((c) => c.id === current.id) || current;
    syncOpenCycleMonthEnd(live);
    const y = live.year;
    const m = live.month;
    const monthEnd = calendarMonthEndIso(y, m);
    if (new Date(live.examEndsAt).getTime() < Date.now() && !String(live.statusOverride || "").trim()) {
      live.examEndsAt = monthEnd;
      live.registrationEndsAt = monthEnd;
      live.resultsAt = isoPlusDays(new Date(monthEnd), 1);
      live.leaderboardAt = live.resultsAt;
      live.updatedAt = new Date().toISOString();
    }
    const needCurrent = !db.results.some((r) => r.cycleId === live.id);
  const curOffset = live.year * 12 + live.month;
  const curSeed = ensureSeedStudentsForCycle(db, live, SEED_STUDENTS_PER_CYCLE, curOffset);
  const pastSeeds = pastCycles.map((cycle) =>
    ensureSeedStudentsForCycle(db, cycle, SEED_STUDENTS_PER_CYCLE, cycle.year * 12 + cycle.month + 100),
  );
    save(db);
    const currentRanks = db.studentRankings.filter((r) => r.cycleId === live.id).length;
    const maxCollegePart = Math.max(
      0,
      ...db.collegeRankings.filter((r) => r.cycleId === live.id).map((r) => r.participants),
    );
    const thinBoard = maxCollegePart > 0 && maxCollegePart <= 2;
    const pastNeedsRebuild = pastCycles.some((cycle, i) => {
      const ranks = db.studentRankings.filter((r) => r.cycleId === cycle.id).length;
      const needResults = !db.results.some((r) => r.cycleId === cycle.id);
      return needResults || ranks < 6 || pastSeeds[i]?.rebuilt || ranks < SEED_STUDENTS_PER_CYCLE;
    });
    if (
      needCurrent ||
      pastNeedsRebuild ||
      currentRanks < 6 ||
      curSeed.rebuilt ||
      thinBoard ||
      currentRanks < SEED_STUDENTS_PER_CYCLE
    ) {
      rebuildSnapshot(live.id, "system-seed");
      for (const cycle of pastCycles) {
        rebuildSnapshot(cycle.id, "system-seed");
      }
    }
  } finally {
    seedingBoards = false;
  }
}

function sampleQuestions(examMonth: string): CsQuestion[] {
  const now = new Date().toISOString();
  const bank: Omit<CsQuestion, "id" | "createdAt" | "examMonth">[] = [
    {
      category: "Cybersecurity Fundamentals",
      difficulty: "Beginner",
      prompt: "What is the primary goal of the CIA triad in information security?",
      options: [
        "Confidentiality, Integrity, Availability",
        "Control, Inspection, Authorization",
        "Cryptography, Intrusion, Authentication",
        "Compliance, Investigation, Assurance",
      ],
      correctIndex: 0,
      marks: 1,
      explanation: "CIA stands for Confidentiality, Integrity, and Availability.",
      status: "active",
    },
    {
      category: "Networking",
      difficulty: "Beginner",
      prompt: "Which port is commonly used for HTTPS?",
      options: ["80", "22", "443", "25"],
      correctIndex: 2,
      marks: 1,
      explanation: "HTTPS typically uses TCP port 443.",
      status: "active",
    },
    {
      category: "Linux",
      difficulty: "Beginner",
      prompt: "Which command lists files in a directory on Linux?",
      options: ["dir", "ls", "list", "show"],
      correctIndex: 1,
      marks: 1,
      explanation: "`ls` lists directory contents.",
      status: "active",
    },
    {
      category: "Web Security",
      difficulty: "Intermediate",
      prompt: "Cross-Site Scripting (XSS) primarily impacts which security property?",
      options: ["Availability", "Integrity of network routing", "Confidentiality of user sessions in the browser", "Disk encryption"],
      correctIndex: 2,
      marks: 1,
      explanation: "XSS can steal session cookies and run attacker scripts in victims' browsers.",
      status: "active",
    },
    {
      category: "Python",
      difficulty: "Beginner",
      prompt: "In Python, which data structure is ordered and mutable?",
      options: ["tuple", "set", "list", "frozenset"],
      correctIndex: 2,
      marks: 1,
      explanation: "Lists are ordered and mutable.",
      status: "active",
    },
    {
      category: "SOC",
      difficulty: "Intermediate",
      prompt: "What does a SIEM primarily help security teams do?",
      options: [
        "Replace endpoint antivirus",
        "Centralize log collection and correlate security events",
        "Automatically patch all servers",
        "Block all outbound traffic",
      ],
      correctIndex: 1,
      marks: 1,
      explanation: "SIEMs aggregate and correlate logs for detection and investigation.",
      status: "active",
    },
    {
      category: "Cloud Security",
      difficulty: "Intermediate",
      prompt: "In cloud shared-responsibility models, who typically manages physical datacenter security?",
      options: ["The customer only", "The cloud provider", "A third-party auditor exclusively", "No one"],
      correctIndex: 1,
      marks: 1,
      explanation: "Providers own physical infrastructure security in standard IaaS/PaaS models.",
      status: "active",
    },
    {
      category: "Threat Intelligence",
      difficulty: "Beginner",
      prompt: "An Indicator of Compromise (IOC) is best described as:",
      options: [
        "A marketing metric",
        "Evidence that a system may have been breached",
        "A password policy",
        "A hardware warranty",
      ],
      correctIndex: 1,
      marks: 1,
      explanation: "IOCs are forensic clues such as hashes, IPs, or domains linked to compromise.",
      status: "active",
    },
  ];
  return bank.map((q) => ({
    ...q,
    id: json.newId(),
    examMonth,
    createdAt: now,
  }));
}

export function getPublicCycle() {
  const cycle = ensureCurrentCycle();
  const status = resolveCycleStatus(cycle) as CycleStatus;
  return {
    ...cycle,
    status,
    statusLabel: status.replace(/_/g, " "),
  };
}

export function listPublishedCycles() {
  ensureCurrentCycle();
  ensurePastClosedCycles(PAST_COHORT_MONTHS);
  ensureUpcomingCohortWindows();
  syncAllCohortBannerCodes();
  return load()
    .cycles.filter((c) => c.published)
    .sort((a, b) => b.year - a.year || b.month - a.month)
    .map((c) => {
      const coded = cohortCodeForMonth(c.year, c.month);
      return {
        id: c.id,
        slug: c.slug,
        label: c.label,
        month: c.month,
        year: c.year,
        status: resolveCycleStatus(c),
        statusLabel: resolveCycleStatus(c).replace(/_/g, " "),
        examStartsAt: c.examStartsAt,
        examEndsAt: c.examEndsAt,
        cohortStartsAt: c.cohortStartsAt,
        cohortApplyStartsAt: c.cohortApplyStartsAt,
        registrationEndsAt: c.registrationEndsAt || "",
        durationLabel: c.durationLabel || "14 weeks",
        cohortBannerTitle: c.cohortBannerTitle || coded.title,
        cohortBannerCode: c.cohortBannerCode || coded.code,
      };
    });
}

export function findCollege(idOrSlug: string) {
  const db = load();
  const key = String(idOrSlug || "").trim();
  return db.colleges.find((c) => c.id === key || c.slug === key) || null;
}

function collegeSearchHaystack(c: {
  name: string;
  city: string;
  state: string;
  university?: string;
  aliases?: string[];
}) {
  const aliasText = Array.isArray(c.aliases) ? c.aliases.join(" ") : "";
  return `${c.name} ${c.city} ${c.state} ${c.university || ""} ${aliasText}`.toLowerCase();
}

/** True if token matches word start OR consecutive word initials (e.g. "sr" → Seshadri Rao). */
function tokenMatchesCollege(hay: string, name: string, token: string) {
  if (!token) return true;
  if (hay.includes(token)) return true;
  const words = name
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
  if (words.some((w) => w.startsWith(token))) return true;
  if (token.length >= 2 && token.length <= 6) {
    const initials = words.map((w) => w[0] || "").join("");
    if (initials.includes(token)) return true;
    // sliding window of consecutive initials length === token
    for (let i = 0; i <= initials.length - token.length; i += 1) {
      if (initials.slice(i, i + token.length) === token) return true;
    }
  }
  return false;
}

export function listColleges(q = "") {
  ensureCurrentCycle();
  const tokens = q
    .trim()
    .toLowerCase()
    .split(/[^a-z0-9]+/i)
    .map((t) => t.trim())
    .filter((t) => t.length >= 1);

  const scoreCollege = (c: CsCollege) => {
    const name = c.name.toLowerCase();
    const hay = collegeSearchHaystack(c);
    const words = name.split(/[^a-z0-9]+/).filter(Boolean);
    const initials = words.map((w) => w[0] || "").join("");
    let score = 0;
    for (const t of tokens) {
      if (words.some((w) => w === t)) score += 120;
      else if (words.some((w) => w.startsWith(t))) score += 80;
      else if (initials.includes(t) || initials.startsWith(t)) score += 90;
      else if (hay.includes(t)) score += 25;
      if (words[0] === t) score += 40;
    }
    if (c.state === "Telangana" || c.state === "Andhra Pradesh") score += 5;
    if (/\bgov(?:ernment|t\.?)?\b|university college of engineering|\bjntuh\b|\bjntua\b|\bjntuk\b|\brgukt\b/i.test(c.name)) {
      score += 15;
    }
    return score;
  };

  return load()
    .colleges.filter((c) => c.status !== "SUSPENDED")
    .filter((c) => {
      if (!tokens.length) return true;
      const hay = collegeSearchHaystack(c);
      return tokens.every((t) => tokenMatchesCollege(hay, c.name, t));
    })
    .sort((a, b) => {
      if (tokens.length) {
        const sd = scoreCollege(b) - scoreCollege(a);
        if (sd) return sd;
      }
      return a.name.localeCompare(b.name);
    })
    .slice(0, 250);
}

/** Top ranked TG + AP colleges for this month (ranked campuses only, max 50). */
export function listPrivateCollegeBoard(query: { q?: string; state?: string; limit?: number } = {}) {
  ensureLeaderboardAtmosphere();
  const db = load();
  const cycle = ensureCurrentCycle();
  const needle = String(query.q || "")
    .trim()
    .toLowerCase();
  const state = String(query.state || "").trim();
  const limit = Math.min(Math.max(Number(query.limit) || 50, 1), 100);

  const rankingByCollege = new Map(
    db.collegeRankings.filter((r) => r.cycleId === cycle.id).map((r) => [r.collegeId, r]),
  );
  const studentsByCollege = new Map<string, number>();
  for (const r of db.studentRankings.filter((x) => x.cycleId === cycle.id)) {
    studentsByCollege.set(r.collegeId, (studentsByCollege.get(r.collegeId) || 0) + 1);
  }

  const rows = db.colleges
    .filter((c) => c.status !== "SUSPENDED")
    .filter((c) => c.state === "Telangana" || c.state === "Andhra Pradesh")
    .filter((c) => rankingByCollege.has(c.id))
    .filter((c) => (state ? c.state === state : true))
    .filter((c) => {
      if (!needle) return true;
      return `${c.name} ${c.city} ${c.state}`.toLowerCase().includes(needle);
    })
    .map((c) => {
      const rank = rankingByCollege.get(c.id)!;
      return {
        id: c.id,
        slug: c.slug,
        name: c.name,
        city: c.city,
        state: c.state,
        collegeRank: rank.rank,
        studentsRanked: studentsByCollege.get(c.id) || rank.participants || 0,
        participants: rank.participants || 0,
        top10: rank.top10 || 0,
        top50: rank.top50 || 0,
        scholarshipWinners: rank.scholarshipWinners || 0,
        topScore: rank.topScore ?? null,
        averageScore: rank.averageScore ?? null,
      };
    })
    .sort((a, b) => a.collegeRank - b.collegeRank)
    .slice(0, limit);

  return {
    cycle: {
      slug: cycle.slug,
      label: cycle.label,
    },
    total: rows.length,
    telangana: rows.filter((r) => r.state === "Telangana").length,
    andhra: rows.filter((r) => r.state === "Andhra Pradesh").length,
    colleges: rows,
  };
}

export function upsertVerifiedCollege(input: {
  name: string;
  city: string;
  state: string;
  university?: string;
  website?: string;
}) {
  const db = load();
  const name = clean(input.name, 120);
  const city = clean(input.city, 80);
  const state = clean(input.state, 40);
  if (!name || !city || !state) throw new CustomerSafeError("College name, city and state are required.", 400);
  if (!["Telangana", "Andhra Pradesh"].includes(state)) {
    throw new CustomerSafeError("CyberSync currently operates in Telangana and Andhra Pradesh.", 400);
  }
  let slug = slugify(name);
  if (!slug) slug = json.newId(4);
  const clash = db.colleges.find((c) => c.slug === slug);
  if (clash) return clash;
  const now = new Date().toISOString();
  const college: CsCollege = {
    id: json.newId(),
    slug,
    name,
    university: clean(input.university, 120),
    city,
    state,
    website: clean(input.website, 200),
    officialEmail: "",
    adminName: "",
    status: "VERIFIED",
    createdAt: now,
    updatedAt: now,
  };
  db.colleges.push(college);
  audit(db, "system", "create_college", "college", college.id);
  save(db);
  return college;
}

export function requestCollege(body: Record<string, unknown>) {
  const db = load();
  const row = {
    id: json.newId(),
    collegeName: clean(body.collegeName, 120),
    university: clean(body.university, 120),
    city: clean(body.city, 80),
    state: clean(body.state, 40),
    website: clean(body.website, 200),
    contactName: clean(body.contactName, 80),
    officialEmail: clean(body.officialEmail, 120).toLowerCase(),
    phone: clean(body.phone, 20),
    status: "NEW",
    createdAt: new Date().toISOString(),
  };
  if (!row.collegeName || !row.city || !row.state) {
    throw new CustomerSafeError("College name, city and state are required.", 400);
  }
  db.collegeRequests.unshift(row);
  audit(db, "public", "college_request", "college_request", row.id);
  save(db);
  return { ok: true, id: row.id };
}

export function registerStudent(body: Record<string, unknown>) {
  const cycle = ensureCurrentCycle();
  const status = resolveCycleStatus(cycle);
  if (status !== "REGISTRATION_OPEN" && status !== "EXAM_LIVE") {
    throw new CustomerSafeError("Registration is closed for this month.", 400);
  }
  const db = load();
  const name = clean(body.name, 80);
  const email = clean(body.email, 120).toLowerCase();
  const phone = clean(body.phone, 20);
  const degree = clean(body.degree, 80);
  const branch = clean(body.branch, 80);
  const year = clean(body.year, 20);
  const campusCode = clean(body.campusCode, 40).toUpperCase();
  let collegeId = clean(body.collegeId, 40);
  const collegeName = clean(body.collegeName, 120);
  const city = clean(body.city, 80);
  const state = clean(body.state, 40) || "Telangana";

  if (!name || name.length < 2) throw new CustomerSafeError("Please enter your name.", 400);
  if (!email.includes("@")) throw new CustomerSafeError("Please enter a valid email.", 400);
  if (!phone || phone.replace(/\D/g, "").length < 10) {
    throw new CustomerSafeError("Please enter a valid phone number.", 400);
  }
  if (!degree || !year) throw new CustomerSafeError("Degree and year are required.", 400);
  if (!branch) throw new CustomerSafeError("Branch is required.", 400);

  if (!collegeId && collegeName) {
    collegeId = upsertVerifiedCollege({ name: collegeName, city: city || "Hyderabad", state }).id;
  }
  if (!collegeId) throw new CustomerSafeError("Please select or enter your college.", 400);
  const college = db.colleges.find((c) => c.id === collegeId);
  if (!college) throw new CustomerSafeError("College not found.", 404);

  if (campusCode) {
    const code = db.campusCodes.find((c) => c.code === campusCode && c.active);
    if (code && code.collegeId !== collegeId) {
      throw new CustomerSafeError("Campus code does not match the selected college.", 400);
    }
  }

  let student = db.students.find((s) => s.email === email);
  const now = new Date().toISOString();
  const token = crypto.randomBytes(24).toString("hex");
  if (student) {
    student.name = name;
    student.phone = phone;
    student.collegeId = collegeId;
    student.degree = degree;
    student.branch = branch;
    student.year = year;
    student.city = city || college.city;
    student.state = state || college.state;
    student.campusCode = campusCode;
    student.sessionToken = token;
    student.updatedAt = now;
  } else {
    student = {
      id: json.newId(),
      publicId: `CS-${json.newId(4).toUpperCase()}`,
      name,
      email,
      phone,
      collegeId,
      degree,
      branch,
      year,
      city: city || college.city,
      state: state || college.state,
      campusCode,
      publicVisible: true,
      sessionToken: token,
      createdAt: now,
      updatedAt: now,
    };
    db.students.push(student);
  }
  audit(db, student.email, "register", "student", student.id, { cycleId: cycle.id });
  save(db);
  return {
    token,
    student: publicStudent(student, college),
    cycle: getPublicCycle(),
  };
}

function publicStudent(s: CsStudent, college?: CsCollege | null) {
  const col = college || findCollege(s.collegeId);
  return {
    id: s.id,
    publicId: s.publicId,
    name: s.name,
    displayName: s.publicVisible ? maskDisplayName(s.name) : "Student",
    email: s.email,
    collegeId: s.collegeId,
    collegeName: col?.name || "",
    collegeSlug: col?.slug || "",
    city: s.city,
    state: s.state,
    degree: s.degree,
    branch: s.branch,
    year: s.year,
    publicVisible: s.publicVisible,
  };
}

export function studentFromToken(token: string) {
  const t = String(token || "").trim();
  if (!t) return null;
  const db = load();
  const s = db.students.find((x) => x.sessionToken === t);
  if (!s) return null;
  return publicStudent(s);
}

export function listOpenExamCycles(now = new Date()) {
  ensureLeaderboardAtmosphere();
  const t = now.getTime();
  return load()
    .cycles.filter((c) => {
      const start = new Date(c.examStartsAt).getTime();
      const end = new Date(c.examEndsAt).getTime();
      return t >= start && t <= end;
    })
    .sort((a, b) => a.year - b.year || a.month - b.month)
    .map((c) => ({
      id: c.id,
      slug: c.slug,
      label: c.label,
      examStartsAt: c.examStartsAt,
      examEndsAt: c.examEndsAt,
    }));
}

function studentAttemptInCalendarMonth(db: CsDb, studentId: string, now = new Date()) {
  return db.attempts.find((a) => {
    if (a.studentId !== studentId) return false;
    if (a.status !== "submitted" && a.status !== "in_progress") return false;
    const when = new Date(a.submittedAt || a.startedAt);
    return sameUtcCalendarMonth(when, now);
  });
}

export function startExam(token: string, ipHash = "", preferredCycleId = "") {
  ensureLeaderboardAtmosphere();
  const db = load();
  const student = db.students.find((s) => s.sessionToken === token);
  if (!student) throw new CustomerSafeError("Please register to start the challenge.", 401);
  if (student.isSeed) throw new CustomerSafeError("Demo accounts cannot write the exam.", 403);

  const open = listOpenExamCycles();
  if (!open.length) {
    throw new CustomerSafeError("No cohort exam is open right now. Check back in the next write window.", 400);
  }

  const monthClash = studentAttemptInCalendarMonth(db, student.id);
  if (monthClash?.status === "submitted") {
    throw new CustomerSafeError(
      "You already wrote a cohort exam this calendar month. One attempt per month — pick one open cohort next month.",
      409,
    );
  }
  if (monthClash?.status === "in_progress") {
    return attemptPayload(monthClash, db, false);
  }

  let cycle =
    (preferredCycleId && db.cycles.find((c) => c.id === preferredCycleId || c.slug === preferredCycleId)) ||
    db.cycles.find((c) => c.slug === ensureCurrentCycle().slug && open.some((o) => o.id === c.id)) ||
    db.cycles.find((c) => c.id === open[0]!.id);

  if (!cycle || !open.some((o) => o.id === cycle!.id)) {
    throw new CustomerSafeError(
      `That cohort is not open for writing. Open now: ${open.map((o) => o.label).join(", ")}. You may write only one of them this month.`,
      400,
    );
  }

  const existing = db.attempts.find((a) => a.cycleId === cycle!.id && a.studentId === student.id);
  if (existing?.status === "submitted") {
    throw new CustomerSafeError("You already submitted this cohort's challenge.", 409);
  }
  if (existing?.status === "in_progress") {
    return attemptPayload(existing, db, false);
  }

  const pool = db.questions.filter((q) => q.status === "active");
  if (!pool.length) throw new CustomerSafeError("Questions are not ready yet. Please check back soon.", 409);

  const picked = shuffleInPlace([...pool]).slice(0, Math.min(20, pool.length));
  const optionOrders = picked.map((q) => shuffleInPlace(q.options.map((_, i) => i)));
  const attempt: CsAttempt = {
    id: json.newId(),
    cycleId: cycle.id,
    studentId: student.id,
    questionIds: picked.map((q) => q.id),
    optionOrders,
    answers: {},
    marked: [],
    startedAt: new Date().toISOString(),
    durationSec: 30 * 60,
    status: "in_progress",
    ipHash,
  };
  db.attempts.push(attempt);
  audit(db, student.email, "exam_start", "attempt", attempt.id, {
    cycleId: cycle.id,
    calendarMonth: calendarMonthKey(),
    openCohorts: open.map((o) => o.slug),
  });
  save(db);
  return { ...attemptPayload(attempt, db, false), openCohorts: open, cycleLabel: cycle.label };
}

function attemptPayload(attempt: CsAttempt, db: CsDb, includeCorrect: boolean) {
  const questions = attempt.questionIds.map((qid, qi) => {
    const q = db.questions.find((x) => x.id === qid);
    if (!q) return null;
    const order = attempt.optionOrders[qi] || q.options.map((_, i) => i);
    const options = order.map((i) => q.options[i]);
    return {
      id: q.id,
      category: q.category,
      difficulty: q.difficulty,
      prompt: q.prompt,
      options,
      marks: q.marks,
      answer: attempt.answers[qid] ?? null,
      marked: attempt.marked.includes(qid),
      ...(includeCorrect ? { correctIndex: order.indexOf(q.correctIndex), explanation: q.explanation } : {}),
    };
  }).filter(Boolean);

  const endsAt = new Date(new Date(attempt.startedAt).getTime() + attempt.durationSec * 1000).toISOString();
  return {
    attemptId: attempt.id,
    cycleId: attempt.cycleId,
    status: attempt.status,
    startedAt: attempt.startedAt,
    endsAt,
    durationSec: attempt.durationSec,
    score: attempt.score ?? null,
    questions,
  };
}

export function saveExamProgress(token: string, body: { answers?: Record<string, number>; marked?: string[] }) {
  const db = load();
  const student = db.students.find((s) => s.sessionToken === token);
  if (!student) throw new CustomerSafeError("Please sign in again.", 401);
  const attempt = db.attempts.find((a) => a.studentId === student.id && a.status === "in_progress");
  if (!attempt) throw new CustomerSafeError("No active attempt.", 404);
  if (body.answers && typeof body.answers === "object") {
    for (const [qid, val] of Object.entries(body.answers)) {
      if (attempt.questionIds.includes(qid) && Number.isInteger(val)) {
        attempt.answers[qid] = Number(val);
      }
    }
  }
  if (Array.isArray(body.marked)) {
    attempt.marked = body.marked.filter((id) => attempt.questionIds.includes(id));
  }
  save(db);
  return { ok: true };
}

export function submitExam(token: string) {
  const db = load();
  const student = db.students.find((s) => s.sessionToken === token);
  if (!student) throw new CustomerSafeError("Please sign in again.", 401);
  const attempt = db.attempts.find((a) => a.studentId === student.id && (a.status === "in_progress" || a.status === "submitted"));
  if (!attempt) throw new CustomerSafeError("No attempt found.", 404);
  const cycle = db.cycles.find((c) => c.id === attempt.cycleId) || ensureCurrentCycle();
  if (attempt.status === "submitted") {
    return studentResultView(student.id, cycle.id);
  }

  let score = 0;
  let maxScore = 0;
  attempt.questionIds.forEach((qid, qi) => {
    const q = db.questions.find((x) => x.id === qid);
    if (!q) return;
    maxScore += q.marks;
    const order = attempt.optionOrders[qi] || q.options.map((_, i) => i);
    const chosen = attempt.answers[qid];
    if (chosen == null) return;
    const originalIndex = order[chosen];
    if (originalIndex === q.correctIndex) score += q.marks;
  });

  const now = new Date().toISOString();
  const durationSec = Math.min(
    attempt.durationSec,
    Math.max(1, Math.round((Date.now() - new Date(attempt.startedAt).getTime()) / 1000)),
  );
  attempt.status = "submitted";
  attempt.submittedAt = now;
  attempt.score = score;

  const peers = [
    ...db.results.filter((r) => r.cycleId === cycle.id && r.studentId !== student.id).map((r) => r.score),
    score,
  ].sort((a, b) => b - a);
  const percentile = percentileRank(peers, score);

  const existing = db.results.find((r) => r.cycleId === cycle.id && r.studentId === student.id);
  if (existing) {
    existing.score = score;
    existing.maxScore = maxScore;
    existing.percentile = percentile;
    existing.durationSec = durationSec;
    existing.submittedAt = now;
  } else {
    db.results.push({
      id: json.newId(),
      cycleId: cycle.id,
      studentId: student.id,
      collegeId: student.collegeId,
      score,
      maxScore,
      percentile,
      durationSec,
      submittedAt: now,
    });
  }

  audit(db, student.email, "exam_submit", "attempt", attempt.id, { score, maxScore });
  save(db);

  // Auto-publish leaderboard snapshot when results window opens or on submit during live ops.
  tryPublishSnapshot(cycle.id, "system");
  return studentResultView(student.id, cycle.id);
}

function tryPublishSnapshot(cycleId: string, actor: string) {
  const db = load();
  const cycle = db.cycles.find((c) => c.id === cycleId);
  if (!cycle) return;
  rebuildSnapshot(cycleId, actor);
}

function byScoreThenTime(a: CsResult, b: CsResult) {
  const sa = a.maxScore > 0 ? a.score / a.maxScore : a.score;
  const sb = b.maxScore > 0 ? b.score / b.maxScore : b.score;
  if (sb !== sa) return sb - sa;
  return a.durationSec - b.durationSec;
}

function displayScore(r: CsResult) {
  if (!r.maxScore) return r.score;
  return Math.round((r.score / r.maxScore) * 1000) / 10;
}

/** Blend seed + real writers for Top 6, then fill remaining places by score. */
function orderResultsWithBlend(db: CsDb, results: CsResult[]): { ordered: CsResult[]; realCount: number; realSlots: number } {
  const isSeed = (studentId: string) => Boolean(db.students.find((s) => s.id === studentId)?.isSeed);
  const seed = results.filter((r) => isSeed(r.studentId)).sort(byScoreThenTime);
  const real = results.filter((r) => !isSeed(r.studentId)).sort(byScoreThenTime);
  const realSlots = realSlotsInTop6(real.length);
  const fakeSlots = Math.max(0, 6 - realSlots);
  const topPool = [...real.slice(0, realSlots), ...seed.slice(0, fakeSlots)].sort(byScoreThenTime);
  const used = new Set(topPool.map((r) => r.studentId));
  const rest = [...real, ...seed].filter((r) => !used.has(r.studentId)).sort(byScoreThenTime);
  return { ordered: [...topPool, ...rest], realCount: real.length, realSlots };
}

export function rebuildSnapshot(cycleId: string, actor = "admin") {
  const db = load();
  const cycle = db.cycles.find((c) => c.id === cycleId);
  if (!cycle) throw new CustomerSafeError("Cycle not found.", 404);
  const results = db.results.filter((r) => r.cycleId === cycleId);
  let snapshot = db.snapshots.find((s) => s.cycleId === cycleId);
  if (!snapshot) {
    snapshot = {
      id: json.newId(),
      cycleId,
      monthSlug: cycle.slug,
      publishedAt: new Date().toISOString(),
      status: "published",
    };
    db.snapshots.push(snapshot);
  } else {
    snapshot.publishedAt = new Date().toISOString();
    snapshot.status = "published";
  }

  db.studentRankings = db.studentRankings.filter((r) => r.cycleId !== cycleId);
  db.collegeRankings = db.collegeRankings.filter((r) => r.cycleId !== cycleId);

  const { ordered: sorted, realCount, realSlots } = orderResultsWithBlend(db, results);
  const scores = sorted.map((r) => displayScore(r));
  sorted.forEach((r, i) => {
    const rank = i + 1;
    const score = displayScore(r);
    db.studentRankings.push({
      id: json.newId(),
      snapshotId: snapshot!.id,
      cycleId,
      rank,
      studentId: r.studentId,
      collegeId: r.collegeId,
      score,
      percentile: percentileRank(scores, score),
      scholarship: scholarshipForRank(rank),
      status: scholarshipForRank(rank) ? "Scholarship" : "Qualified",
    });
  });

  const byCollege = new Map<string, CsResult[]>();
  for (const r of results) {
    const list = byCollege.get(r.collegeId) || [];
    list.push(r);
    byCollege.set(r.collegeId, list);
  }
  const collegeRows: CsCollegeRank[] = [];
  for (const [collegeId, list] of byCollege) {
    const scoresC = list.map((x) => displayScore(x)).sort((a, b) => b - a);
    const topScore = scoresC[0] || 0;
    const averageScore = list.reduce((n, x) => n + displayScore(x), 0) / list.length;
    const studentRanks = db.studentRankings.filter((s) => s.cycleId === cycleId && s.collegeId === collegeId);
    const top10 = studentRanks.filter((s) => s.rank <= 10).length;
    const top50 = studentRanks.filter((s) => s.rank <= 50).length;
    const scholarshipWinners = studentRanks.filter((s) => s.scholarship).length;
    collegeRows.push({
      id: json.newId(),
      snapshotId: snapshot.id,
      cycleId,
      rank: 0,
      collegeId,
      participants: list.length,
      averageScore: Math.round(averageScore * 10) / 10,
      topScore,
      top10,
      top50,
      scholarshipWinners,
      rankingScore: collegeRankingScore(
        { topScore, averageScore, participants: list.length },
        db.settings.collegeWeights,
      ),
    });
  }
  collegeRows.sort((a, b) => {
    if (b.rankingScore !== a.rankingScore) return b.rankingScore - a.rankingScore;
    if (b.topScore !== a.topScore) return b.topScore - a.topScore;
    return b.participants - a.participants;
  });
  collegeRows.forEach((row, i) => {
    row.rank = i + 1;
  });
  db.collegeRankings.push(...collegeRows);
  audit(db, actor, "publish_leaderboard", "snapshot", snapshot.id, {
    cycleId,
    students: sorted.length,
    realCount,
    realSlotsInTop6: realSlots,
  });
  save(db);
  return snapshot;
}

function studentResultView(studentId: string, cycleId: string) {
  const db = load();
  const result = db.results.find((r) => r.cycleId === cycleId && r.studentId === studentId);
  const student = db.students.find((s) => s.id === studentId);
  if (!result || !student) throw new CustomerSafeError("Result not found.", 404);
  const ranking = db.studentRankings.find((r) => r.cycleId === cycleId && r.studentId === studentId);
  const collegeRank = db.collegeRankings.find((r) => r.cycleId === cycleId && r.collegeId === student.collegeId);
  const withinCollege = db.studentRankings
    .filter((r) => r.cycleId === cycleId && r.collegeId === student.collegeId)
    .sort((a, b) => a.rank - b.rank);
  const myCollegeRank = withinCollege.findIndex((r) => r.studentId === studentId) + 1 || null;
  return {
    score: result.score,
    maxScore: result.maxScore,
    percentile: ranking?.percentile ?? result.percentile,
    individualRank: ranking?.rank ?? null,
    collegeRank: collegeRank?.rank ?? null,
    rankInCollege: myCollegeRank,
    scholarship: ranking?.scholarship || "",
    status: ranking?.status || "Submitted",
    submittedAt: result.submittedAt,
    cycle: getPublicCycle(),
  };
}

export function getLeaderboard(query: {
  month?: string;
  tab?: string;
  state?: string;
  college?: string;
  q?: string;
  limit?: number;
}) {
  ensureLeaderboardAtmosphere();
  const db = load();
  const month = query.month || getPublicCycle().slug;
  const cycle = db.cycles.find((c) => c.slug === month) || db.cycles[0];
  if (!cycle) {
    return {
      cycle: null,
      students: [],
      colleges: [],
      top6: [],
      rest: [],
      thisMonth: null,
      lastMonth: null,
      pastCohorts: [],
      openCohorts: listOpenExamCycles(),
      methodology: methodologyText(),
      howItWorks: LEADERBOARD_HOW_IT_WORKS,
      blend: { realWriters: 0, realSlotsInTop6: 0, seedInTop6: 6 },
    };
  }
  const snapshot = db.snapshots.find((s) => s.cycleId === cycle.id && s.status === "published");
  const status = resolveCycleStatus(cycle);
  const show =
    Boolean(snapshot) ||
    status === "RESULTS_LIVE" ||
    status.startsWith("COHORT") ||
    status === "CAPSTONE_WEEK" ||
    status === "INTERNSHIP_SELECTION" ||
    status === "EXAM_CLOSED" ||
    status === "EXAM_LIVE" ||
    status === "REGISTRATION_OPEN";

  const limit = Math.min(Number(query.limit) || 50, 200);
  const q = String(query.q || "").trim().toLowerCase();
  const state = String(query.state || "").trim();
  const collegeFilter = String(query.college || "").trim();

  function maskPublicEmail(email: string): string {
    const e = String(email || "").trim().toLowerCase();
    const at = e.lastIndexOf("@");
    if (at < 1) return "xxxxxxxx@gmail.com";
    const domain = e.slice(at + 1);
    // Always show masked local-part; keep real domain when present, else gmail.com
    if (!domain || domain.endsWith(".local")) return "xxxxxxxx@gmail.com";
    return `xxxxxxxx@${domain}`;
  }

  let students = show
    ? db.studentRankings.filter((r) => r.cycleId === cycle.id).sort((a, b) => a.rank - b.rank)
    : [];
  let colleges = show
    ? db.collegeRankings.filter((r) => r.cycleId === cycle.id).sort((a, b) => a.rank - b.rank)
    : [];

  if (state) {
    const ids = new Set(db.colleges.filter((c) => c.state === state).map((c) => c.id));
    students = students.filter((r) => ids.has(r.collegeId));
    colleges = colleges.filter((r) => ids.has(r.collegeId));
  }
  if (collegeFilter) {
    const col = findCollege(collegeFilter);
    if (col) {
      students = students.filter((r) => r.collegeId === col.id);
      colleges = colleges.filter((r) => r.collegeId === col.id);
    }
  }

  const mapStudent = (r: CsStudentRank) => {
    const s = db.students.find((x) => x.id === r.studentId);
    const c = db.colleges.find((x) => x.id === r.collegeId);
    // CyberSync public board shows full names (TG/AP seed leaders + real writers who opted in).
    const full = String(s?.name || "").trim();
    const display = s?.publicVisible && full ? full : s?.publicId || "Student";
    return {
      rank: r.rank,
      displayName: display,
      publicId: s?.publicId || "",
      emailMasked: maskPublicEmail(s?.email || ""),
      collegeName: c?.name || "",
      collegeSlug: c?.slug || "",
      city: c?.city || s?.city || "",
      state: c?.state || s?.state || "",
      score: r.score,
      percentile: r.percentile,
      scholarship: r.scholarship,
      status: r.status,
      isSeed: Boolean(s?.isSeed),
    };
  };

  const studentRows = students
    .slice(0, limit)
    .map(mapStudent)
    .filter((row) => {
      if (!q) return true;
      return `${row.displayName} ${row.collegeName} ${row.city}`.toLowerCase().includes(q);
    });

  const collegeRows = colleges
    .slice(0, limit)
    .map((r) => {
      const c = db.colleges.find((x) => x.id === r.collegeId);
      return {
        rank: r.rank,
        collegeId: r.collegeId,
        name: c?.name || "",
        slug: c?.slug || "",
        city: c?.city || "",
        state: c?.state || "",
        participants: r.participants,
        averageScore: r.averageScore,
        topScore: r.topScore,
        top10: r.top10,
        top50: r.top50,
        scholarshipWinners: r.scholarshipWinners,
        rankingScore: r.rankingScore,
      };
    })
    .filter((row) => {
      if (!q) return true;
      return `${row.name} ${row.city}`.toLowerCase().includes(q);
    });

  const top6 = studentRows.filter((s) => s.rank <= 6);
  const rest = studentRows.filter((s) => s.rank > 6 && s.rank <= 16);

  const currentSlug = getPublicCycle().slug;
  const prev = ensurePreviousCycle();
  const thisMonthRows = db.studentRankings
    .filter((r) => r.cycleId === (db.cycles.find((c) => c.slug === currentSlug)?.id || cycle.id))
    .sort((a, b) => a.rank - b.rank)
    .slice(0, 16)
    .map(mapStudent);
  const lastMonthRows = db.studentRankings
    .filter((r) => r.cycleId === prev.id)
    .sort((a, b) => a.rank - b.rank)
    .slice(0, 6)
    .map(mapStudent);

  const pastCohorts = db.cycles
    .filter((c) => c.published && c.slug !== currentSlug)
    .sort((a, b) => b.year - a.year || b.month - a.month)
    .map((c) => {
      const rows = db.studentRankings
        .filter((r) => r.cycleId === c.id)
        .sort((a, b) => a.rank - b.rank)
        .slice(0, 10)
        .map(mapStudent);
      return {
        slug: c.slug,
        label: c.label,
        year: c.year,
        month: c.month,
        top6: rows.filter((r) => r.rank <= 6),
        students: rows,
      };
    })
    .filter((c) => c.students.length > 0);

  const realWriters = db.results.filter((r) => {
    if (r.cycleId !== cycle.id) return false;
    return !db.students.find((s) => s.id === r.studentId)?.isSeed;
  }).length;
  const realSlots = realSlotsInTop6(realWriters);

  return {
    cycle: {
      id: cycle.id,
      slug: cycle.slug,
      label: cycle.label,
      status: resolveCycleStatus(cycle),
      published: Boolean(snapshot),
      examStartsAt: cycle.examStartsAt,
      examEndsAt: cycle.examEndsAt,
    },
    students: studentRows,
    colleges: collegeRows,
    top6,
    rest,
    thisMonth: {
      slug: currentSlug,
      label: db.cycles.find((c) => c.slug === currentSlug)?.label || cycle.label,
      top6: thisMonthRows.filter((s) => s.rank <= 6),
      rest: thisMonthRows.filter((s) => s.rank > 6 && s.rank <= 16),
    },
    lastMonth: {
      slug: prev.slug,
      label: prev.label,
      top6: lastMonthRows,
    },
    pastCohorts,
    openCohorts: listOpenExamCycles(),
    methodology: methodologyText(db.settings.collegeWeights),
    howItWorks: LEADERBOARD_HOW_IT_WORKS,
    blend: {
      realWriters,
      realSlotsInTop6: realSlots,
      seedInTop6: Math.max(0, 6 - realSlots),
    },
    months: listPublishedCycles(),
  };
}

function methodologyText(w: CollegeRankingWeights = DEFAULT_COLLEGE_WEIGHTS) {
  return {
    summary:
      "College rank uses a weighted score: highest student score, college average score, and participation (capped).",
    weights: w,
    formula: `rankingScore = topScore×${w.topScore} + average×${w.average} + (min(participants,${w.participantCap})/${w.participantCap})×100×${w.participants}`,
    tieBreak: "Higher top score, then more participants.",
  };
}

export function getCollegeProfile(slug: string, month?: string) {
  ensureCurrentCycle();
  const db = load();
  const college = findCollege(slug);
  if (!college) throw new CustomerSafeError("College not found.", 404);
  const cycle = month
    ? db.cycles.find((c) => c.slug === month)
    : db.cycles.find((c) => c.slug === getPublicCycle().slug);
  const board = cycle ? getLeaderboard({ month: cycle.slug, college: college.slug, limit: 100 }) : null;
  const campusCodes = cycle
    ? db.campusCodes.filter((c) => c.collegeId === college.id && c.cycleId === cycle.id && c.active)
    : [];
  return {
    college,
    cycle: board?.cycle || null,
    ranking: board?.colleges[0] || null,
    students: board?.students || [],
    campusCodes: campusCodes.map((c) => c.code),
    methodology: board?.methodology || methodologyText(),
  };
}

export function getCampusStats() {
  const cycle = getPublicCycle();
  const board = getLeaderboard({ month: cycle.slug, limit: 10 });
  const db = load();
  return {
    cycle,
    studentsParticipating: db.results.filter((r) => r.cycleId === cycle.id).length,
    collegesParticipating: new Set(db.results.filter((r) => r.cycleId === cycle.id).map((r) => r.collegeId)).size,
    topColleges: board.colleges.slice(0, 5),
    topStudents: board.students.slice(0, 5),
    scholarships: board.top6,
  };
}

export function getStudentDashboard(token: string) {
  const me = studentFromToken(token);
  if (!me) throw new CustomerSafeError("Please register or sign in.", 401);
  const cycle = getPublicCycle();
  const db = load();
  const result = db.results.find((r) => r.cycleId === cycle.id && r.studentId === me.id);
  const ranking = db.studentRankings.find((r) => r.cycleId === cycle.id && r.studentId === me.id);
  const collegeRank = db.collegeRankings.find((r) => r.cycleId === cycle.id && r.collegeId === me.collegeId);
  const attempt = db.attempts.find((a) => a.cycleId === cycle.id && a.studentId === me.id);
  return {
    student: me,
    cycle,
    attemptStatus: attempt?.status || "none",
    result: result
      ? {
          score: result.score,
          maxScore: result.maxScore,
          percentile: ranking?.percentile ?? result.percentile,
          individualRank: ranking?.rank ?? null,
          collegeRank: collegeRank?.rank ?? null,
          scholarship: ranking?.scholarship || "",
        }
      : null,
    myCollege: getLeaderboard({ month: cycle.slug, college: me.collegeSlug, limit: 20 }),
  };
}

export function adminCreateCampusCode(collegeId: string, cycleId: string, actor: string) {
  const db = load();
  const college = db.colleges.find((c) => c.id === collegeId);
  const cycle = db.cycles.find((c) => c.id === cycleId);
  if (!college || !cycle) throw new CustomerSafeError("College or cycle not found.", 404);
  const code = `CYBER-${slugify(college.name).slice(0, 8).toUpperCase()}-${cycle.slug.slice(5).toUpperCase()}`;
  const existing = db.campusCodes.find((c) => c.code === code);
  if (existing) return existing;
  const row = { id: json.newId(), collegeId, cycleId, code, active: true };
  db.campusCodes.push(row);
  audit(db, actor, "campus_code", "campus_code", row.id, { code });
  save(db);
  return row;
}

export function adminUpsertCycle(body: Record<string, unknown>, actor: string) {
  const db = load();
  const now = new Date().toISOString();
  const current = ensureCurrentCycle();

  let cycle =
    (body.cycleId ? db.cycles.find((c) => c.id === String(body.cycleId)) : null) ||
    (body.slug ? db.cycles.find((c) => c.slug === String(body.slug)) : null) ||
    null;

  const year = Number(body.year) || cycle?.year || current.year;
  const month = Number(body.month) || cycle?.month || current.month;
  const slug = monthSlug(year, month);

  if (!cycle) {
    cycle = db.cycles.find((c) => c.slug === slug) || null;
  }

  if (!cycle) {
    cycle = {
      id: json.newId(),
      slug,
      label: clean(body.label, 80) || monthLabel(year, month),
      month,
      year,
      statusOverride: clean(body.statusOverride, 40),
      registrationStartsAt: String(body.registrationStartsAt || now),
      examStartsAt: String(body.examStartsAt || now),
      examEndsAt: String(body.examEndsAt || now),
      resultsAt: String(body.resultsAt || now),
      leaderboardAt: String(body.leaderboardAt || now),
      cohortApplyStartsAt: String(body.cohortApplyStartsAt || now),
      cohortStartsAt: String(body.cohortStartsAt || now),
      capstoneAt: String(body.capstoneAt || now),
      internshipAt: String(body.internshipAt || now),
      durationLabel: clean(body.durationLabel, 40) || "14 weeks",
      cohortBannerTitle: clean(body.cohortBannerTitle, 40) || cohortCodeForMonth(year, month).title,
      cohortBannerCode: clean(body.cohortBannerCode, 40) || cohortCodeForMonth(year, month).code,
      registrationEndsAt: String(body.registrationEndsAt || body.cohortStartsAt || now),
      published: body.published !== false,
      createdAt: now,
      updatedAt: now,
    };
    db.cycles.unshift(cycle);
  } else {
    const nextSlug = slug;
    if (nextSlug !== cycle.slug) {
      const clash = db.cycles.find((c) => c.slug === nextSlug && c.id !== cycle!.id);
      if (clash) throw new CustomerSafeError("Another cycle already uses that month.", 400);
    }
    Object.assign(cycle, {
      year,
      month,
      slug: nextSlug,
      label: body.label != null ? clean(body.label, 80) || monthLabel(year, month) : cycle.label || monthLabel(year, month),
      statusOverride: body.statusOverride != null ? clean(body.statusOverride, 40) : cycle.statusOverride,
      registrationStartsAt: body.registrationStartsAt ? String(body.registrationStartsAt) : cycle.registrationStartsAt,
      examStartsAt: body.examStartsAt ? String(body.examStartsAt) : cycle.examStartsAt,
      examEndsAt: body.examEndsAt ? String(body.examEndsAt) : cycle.examEndsAt,
      resultsAt: body.resultsAt ? String(body.resultsAt) : cycle.resultsAt,
      leaderboardAt: body.leaderboardAt ? String(body.leaderboardAt) : cycle.leaderboardAt,
      cohortApplyStartsAt: body.cohortApplyStartsAt ? String(body.cohortApplyStartsAt) : cycle.cohortApplyStartsAt,
      cohortStartsAt: body.cohortStartsAt ? String(body.cohortStartsAt) : cycle.cohortStartsAt,
      capstoneAt: body.capstoneAt ? String(body.capstoneAt) : cycle.capstoneAt,
      internshipAt: body.internshipAt ? String(body.internshipAt) : cycle.internshipAt,
      durationLabel:
        body.durationLabel != null ? clean(body.durationLabel, 40) || "14 weeks" : cycle.durationLabel || "14 weeks",
      cohortBannerTitle:
        body.cohortBannerTitle != null
          ? clean(body.cohortBannerTitle, 40) || cohortCodeForMonth(year, month).title
          : cycle.cohortBannerTitle || cohortCodeForMonth(year, month).title,
      cohortBannerCode:
        body.cohortBannerCode != null
          ? clean(body.cohortBannerCode, 40) || cohortCodeForMonth(year, month).code
          : cycle.cohortBannerCode || cohortCodeForMonth(year, month).code,
      registrationEndsAt: body.registrationEndsAt
        ? String(body.registrationEndsAt)
        : cycle.registrationEndsAt || cycle.cohortStartsAt,
      published: body.published != null ? body.published !== false : cycle.published,
      updatedAt: now,
    });
  }
  audit(db, actor, "upsert_cycle", "cycle", cycle.id, { slug: cycle.slug, label: cycle.label });
  save(db);
  return getPublicCycle();
}

export function adminAddQuestion(body: Record<string, unknown>, actor: string) {
  const db = load();
  const options = Array.isArray(body.options) ? body.options.map((o) => clean(o, 300)) : [];
  if (options.length < 2) throw new CustomerSafeError("At least 2 options required.", 400);
  const correctIndex = Number(body.correctIndex);
  if (!Number.isInteger(correctIndex) || correctIndex < 0 || correctIndex >= options.length) {
    throw new CustomerSafeError("Invalid correctIndex.", 400);
  }
  const q: CsQuestion = {
    id: json.newId(),
    category: clean(body.category, 80) || "Cybersecurity Fundamentals",
    difficulty: clean(body.difficulty, 40) || "Beginner",
    prompt: clean(body.prompt, 800),
    options,
    correctIndex,
    marks: Math.max(1, Number(body.marks) || 1),
    explanation: clean(body.explanation, 800),
    examMonth: clean(body.examMonth, 20) || getPublicCycle().slug,
    status: clean(body.status, 20) || "active",
    createdAt: new Date().toISOString(),
  };
  if (!q.prompt) throw new CustomerSafeError("Question prompt required.", 400);
  db.questions.push(q);
  audit(db, actor, "add_question", "question", q.id);
  save(db);
  return { id: q.id, category: q.category, difficulty: q.difficulty };
}

export function adminStats() {
  ensureCurrentCycle();
  const db = load();
  const cycle = getPublicCycle();
  const realStudents = db.students.filter((s) => !s.isSeed && !String(s.email || "").startsWith("seed+"));
  return {
    cycle,
    students: realStudents.length,
    colleges: db.colleges.length,
    questions: db.questions.filter((q) => q.status === "active").length,
    attempts: db.attempts.filter((a) => a.cycleId === cycle.id).length,
    results: db.results.filter((r) => r.cycleId === cycle.id).length,
    collegeRequests: db.collegeRequests.filter((r) => r.status === "NEW").length,
  };
}

export function adminListStudents(q = "", opts?: { includeSeed?: boolean }) {
  ensureCurrentCycle();
  const db = load();
  const cycle = getPublicCycle();
  const needle = q.trim().toLowerCase();
  const collegeById = new Map(db.colleges.map((c) => [c.id, c]));
  return db.students
    .filter((s) => (opts?.includeSeed ? true : !s.isSeed && !String(s.email || "").startsWith("seed+")))
    .map((s) => {
      const college = collegeById.get(s.collegeId);
      const result = db.results.find((r) => r.cycleId === cycle.id && r.studentId === s.id);
      const ranking = db.studentRankings.find((r) => r.cycleId === cycle.id && r.studentId === s.id);
      const attempt = db.attempts.find((a) => a.cycleId === cycle.id && a.studentId === s.id);
      return {
        id: s.id,
        publicId: s.publicId,
        name: s.name,
        email: s.email,
        phone: s.phone,
        collegeId: s.collegeId,
        collegeName: college?.name || "",
        collegeCity: college?.city || s.city,
        collegeState: college?.state || s.state,
        degree: s.degree,
        branch: s.branch,
        year: s.year,
        campusCode: s.campusCode,
        city: s.city,
        state: s.state,
        createdAt: s.createdAt,
        updatedAt: s.updatedAt,
        attemptStatus: attempt?.status || "none",
        score: result?.score ?? null,
        maxScore: result?.maxScore ?? null,
        rank: ranking?.rank ?? null,
        scholarship: ranking?.scholarship || "",
        isSeed: Boolean(s.isSeed),
      };
    })
    .filter((s) => {
      if (!needle) return true;
      return `${s.name} ${s.email} ${s.phone} ${s.collegeName} ${s.publicId} ${s.branch} ${s.degree}`
        .toLowerCase()
        .includes(needle);
    })
    .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
}

export function adminListCollegeRequests() {
  const db = load();
  return [...db.collegeRequests].sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
}

export function adminResolveCollegeRequest(
  id: string,
  body: { status?: string; createCollege?: boolean },
  actor: string,
) {
  const status = clean(body.status, 20).toUpperCase() || "REVIEWED";
  const existing = load().collegeRequests.find((r) => r.id === id);
  if (!existing) throw new CustomerSafeError("Request not found.", 404);

  let college = null as ReturnType<typeof upsertVerifiedCollege> | null;
  if (body.createCollege && status === "APPROVED") {
    college = upsertVerifiedCollege({
      name: existing.collegeName,
      city: existing.city,
      state: existing.state,
      university: existing.university,
      website: existing.website,
    });
  }

  const db = load();
  const row = db.collegeRequests.find((r) => r.id === id);
  if (!row) throw new CustomerSafeError("Request not found.", 404);
  row.status = status;
  audit(db, actor, "resolve_college_request", "college_request", id, { status, collegeId: college?.id });
  save(db);
  return { request: row, college };
}

export function adminListQuestions(q = "") {
  const db = load();
  const needle = q.trim().toLowerCase();
  return db.questions
    .filter((item) => {
      if (!needle) return true;
      return `${item.prompt} ${item.category} ${item.difficulty} ${item.examMonth}`.toLowerCase().includes(needle);
    })
    .map((item) => ({
      id: item.id,
      category: item.category,
      difficulty: item.difficulty,
      prompt: item.prompt,
      optionsCount: item.options.length,
      marks: item.marks,
      examMonth: item.examMonth,
      status: item.status,
      createdAt: item.createdAt,
    }))
    .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
}

export function adminSetQuestionStatus(id: string, status: string, actor: string) {
  const db = load();
  const q = db.questions.find((x) => x.id === id);
  if (!q) throw new CustomerSafeError("Question not found.", 404);
  q.status = clean(status, 20) || q.status;
  audit(db, actor, "question_status", "question", id, { status: q.status });
  save(db);
  return q;
}

export function adminSetCollegeStatus(id: string, status: string, actor: string) {
  const db = load();
  const c = db.colleges.find((x) => x.id === id);
  if (!c) throw new CustomerSafeError("College not found.", 404);
  const next = clean(status, 20).toUpperCase();
  if (!["PENDING", "VERIFIED", "SUSPENDED"].includes(next)) {
    throw new CustomerSafeError("Invalid college status.", 400);
  }
  c.status = next as CsCollege["status"];
  c.updatedAt = new Date().toISOString();
  audit(db, actor, "college_status", "college", id, { status: next });
  save(db);
  return c;
}

export function adminListCampusCodes() {
  const db = load();
  const collegeById = new Map(db.colleges.map((c) => [c.id, c]));
  const cycleById = new Map(db.cycles.map((c) => [c.id, c]));
  return db.campusCodes.map((row) => ({
    ...row,
    collegeName: collegeById.get(row.collegeId)?.name || "",
    cycleLabel: cycleById.get(row.cycleId)?.label || "",
  }));
}

export function adminListCycles() {
  ensureCurrentCycle();
  const db = load();
  return db.cycles.map((c) => ({
    ...c,
    status: resolveCycleStatus(c),
  }));
}

export function adminOverview() {
  const stats = adminStats();
  const db = load();
  return {
    ...stats,
    cycles: adminListCycles(),
    recentStudents: adminListStudents("").slice(0, 8),
    openCollegeRequests: db.collegeRequests.filter((r) => r.status === "NEW").slice(0, 8),
    campusCodes: adminListCampusCodes().slice(0, 20),
  };
}

function mergeSiteContent(partial?: Partial<CsSiteContent> | null): CsSiteContent {
  const out = { ...DEFAULT_SITE_CONTENT };
  if (!partial) return out;
  const longKeys = new Set<keyof CsSiteContent>([
    "heroLead",
    "heroSupportExtra",
    "heroTrainingNote",
    "posterTicker",
    "howSteps",
    "howSubtitle",
    "leaderboardIntro",
    "collegesIntro",
    "challengeIntro",
    "applyIntro",
    "trustLine",
  ]);
  for (const key of Object.keys(DEFAULT_SITE_CONTENT) as (keyof CsSiteContent)[]) {
    if (partial[key] != null && String(partial[key]).length) {
      out[key] = clean(String(partial[key]), longKeys.has(key) ? 4000 : 300);
    }
  }
  return out;
}

export function getPublicSiteContent(): CsSiteContent {
  return mergeSiteContent(load().settings.siteContent);
}

export function adminUpdateSiteContent(body: Record<string, unknown>, actor: string): CsSiteContent {
  const db = load();
  const next = mergeSiteContent({ ...(db.settings.siteContent || {}), ...(body as Partial<CsSiteContent>) });
  db.settings.siteContent = next;
  audit(db, actor, "update_site_content", "settings", "siteContent");
  save(db);
  return next;
}
