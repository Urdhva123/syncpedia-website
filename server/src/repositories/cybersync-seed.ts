/**
 * Seed TG + AP private-college demo students for live leaderboard atmosphere.
 * Real exam writers are blended on top via rebuildSnapshot — seeds are never removed mid-month
 * except when redistributing a thin (1-per-college) board so college stats look real.
 */
import * as json from "./json-store.js";

type SeedCollege = { id: string; name: string; city: string; state: string; status: string };
type SeedStudent = {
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
  isSeed?: boolean;
  createdAt: string;
  updatedAt: string;
};
type SeedResult = {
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
type SeedCycle = { id: string; slug: string };
type SeedDb = {
  colleges: SeedCollege[];
  students: SeedStudent[];
  results: SeedResult[];
};

const FIRST = [
  "Aarav", "Sai", "Ananya", "Rohan", "Ishita", "Karthik", "Sneha", "Vikram", "Divya", "Nikhil",
  "Pooja", "Aditya", "Meera", "Harsh", "Lavanya", "Surya", "Kavya", "Arjun", "Nandini", "Ravi",
  "Shreya", "Pranav", "Aishwarya", "Varun", "Tejaswini", "Abhinav", "Keerthana", "Manish", "Sanjana", "Rahul",
  "Bhavana", "Yashwanth", "Harini", "Siddharth", "Meghana", "Gowtham", "Pallavi", "Sandeep", "Chaitanya", "Srija",
  "Tanvi", "Hrithik", "Sowmya", "Deepak", "Anjali", "Vamsi", "Ritika", "Mahesh", "Swathi", "Kiran",
  "Neha", "Phani", "Ayesha", "Lokesh", "Ramya", "Naveen", "Siri", "Dinesh", "Jahnavi", "Ashwin",
  "Mounika", "Tarun", "Spandana", "Vishal", "Lasya", "Sumanth", "Charitha", "Anirudh", "Bindu", "Pavan",
  "Srinivas", "Lakshmi", "Venkat", "Padma", "Krishna", "Jyothi", "Satish", "Geetha", "Ramesh", "Sunitha",
  "Pradeep", "Madhavi", "Suresh", "Indira", "Naresh", "Rekha", "Gopal", "Hema", "Bharath", "Usha",
];

const LAST = [
  "Reddy", "Sharma", "Naidu", "Rao", "Patel", "Iyer", "Goud", "Chowdary", "Varma", "Krishna",
  "Sastry", "Babu", "Prasad", "Raju", "Kumar", "Shetty", "Das", "Nair", "Pillai", "Agarwal",
  "Acharya", "Bharath", "Challa", "Devulapalli", "Eswar", "Farooq", "Gajjala", "Hegde", "Inamdar", "Joshi",
  "Kandukuri", "Lingam", "Murthy", "Nagireddy", "Oruganti", "Pothineni", "Qureshi", "Ravipati", "Somayajulu", "Thota",
  "Yadav", "Gupta", "Singh", "Begum", "Shaik", "Mohammed", "Ahmed", "Khan", "Syed", "Hussain",
  "Venkatesh", "Narasimha", "Srinivasa", "Paramesh", "Mallesh", "Raghava", "Satyanarayana", "Veerabhadra",
  "Kothari", "Banda", "Chetty", "Duggirala", "Elluru", "Garikapati", "Hotkar", "Immadi", "Jonnalagadda", "Kolli",
  "Lakkakula", "Mandava", "Nallamothu", "Oleti", "Pamulapati", "Rangineni", "Sunkara", "Tummala", "Uppalapati", "Vemuri",
];

const SKIP =
  /jntuh college of engineering|jntu kakinada college|jntua college of engineering|osmania university college|university college of engineering|university of hyderabad|andhra university college|kakatiya university college|\biiit\b|\bnit\b|\biit\b|government|govt\./i;

/** Default seed size — enough for clustered college counts (not one student each). */
export const SEED_STUDENTS_PER_CYCLE = 180;
/** Bump to force redistribute campus headcounts + unique names on deploy. */
export const SEED_LAYOUT_VERSION = 5;

function seedEmailPrefix(cycleSlug: string): string {
  return `seed+${cycleSlug}+L${SEED_LAYOUT_VERSION}+`;
}

function isCycleSeedEmail(email: string, cycleSlug: string): boolean {
  return email.startsWith(`seed+${cycleSlug}+`);
}

export function privateTgApColleges(db: SeedDb): SeedCollege[] {
  return db.colleges.filter((c) => {
    if (c.state !== "Telangana" && c.state !== "Andhra Pradesh") return false;
    if (c.status === "SUSPENDED") return false;
    if (SKIP.test(c.name)) return false;
    return true;
  });
}

function hashStr(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i += 1) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Stable prestige order so the same colleges keep stronger boards across deploys. */
function rankedColleges(colleges: SeedCollege[]): SeedCollege[] {
  return [...colleges].sort((a, b) => {
    const ha = hashStr(a.id);
    const hb = hashStr(b.id);
    if (ha !== hb) return ha - hb;
    return a.name.localeCompare(b.name);
  });
}

function weightForCollegeIndex(idx: number): number {
  if (idx < 12) return 16;
  if (idx < 28) return 9;
  if (idx < 55) return 5;
  if (idx < 90) return 2;
  return 1;
}

/** Weighted pick — top campuses get many writers; top scorers stay on busy campuses. */
function collegeForSeedIndex(ranked: SeedCollege[], i: number, nameOffset: number): SeedCollege {
  // Keep high scores on stronger campuses so college #1–#20 show real headcounts.
  const pool = i < 70 ? ranked.slice(0, Math.min(40, ranked.length)) : ranked;
  const weights = pool.map((_, idx) => weightForCollegeIndex(idx));
  const total = weights.reduce((n, w) => n + w, 0);
  let x = (hashStr(`seed-pick-${nameOffset}-${i}`) % total) + 1;
  for (let j = 0; j < pool.length; j += 1) {
    x -= weights[j]!;
    if (x <= 0) return pool[j]!;
  }
  return pool[0]!;
}

function seededScore(i: number): number {
  const base = [98, 96, 94, 92, 90, 88, 86, 85, 84, 83, 82, 81, 80, 79, 78, 77, 76, 75, 74, 73];
  if (i < base.length) return base[i]!;
  return Math.max(58, 72 - Math.floor((i - base.length) * 0.35));
}

function maxStudentsPerCollege(students: SeedStudent[]): number {
  const map = new Map<string, number>();
  for (const s of students) {
    map.set(s.collegeId, (map.get(s.collegeId) || 0) + 1);
  }
  let max = 0;
  for (const n of map.values()) if (n > max) max = n;
  return max;
}

function wipeCycleSeeds(db: SeedDb, cycle: SeedCycle, existingSeeds: SeedStudent[]) {
  const ids = new Set(existingSeeds.map((s) => s.id));
  db.results = db.results.filter((r) => !(r.cycleId === cycle.id && ids.has(r.studentId)));
  db.students = db.students.filter((s) => !ids.has(s.id));
}

/** Unique names for one cycle — surnames unique first (Top board), then reuse only if needed. */
function uniqueSeedNames(count: number, nameOffset: number): string[] {
  const pairs: string[] = [];
  const usedFull = new Set<string>();
  const usedLast = new Set<string>();

  const pick = (firstIdx: number, lastIdx: number) => {
    const first = FIRST[((firstIdx % FIRST.length) + FIRST.length) % FIRST.length]!;
    const last = LAST[((lastIdx % LAST.length) + LAST.length) % LAST.length]!;
    return { first, last, full: `${first} ${last}` };
  };

  // Pass 1: every surname at most once (covers Top 6 / early ranks).
  for (let n = 0; n < LAST.length * 3 && pairs.length < count && pairs.length < LAST.length; n += 1) {
    const lastIdx = (n * 7 + nameOffset * 3) % LAST.length;
    const firstIdx = (n * 11 + nameOffset * 5 + Math.floor(n / LAST.length) * 17) % FIRST.length;
    const { last, full } = pick(firstIdx, lastIdx);
    if (usedLast.has(last) || usedFull.has(full)) continue;
    usedLast.add(last);
    usedFull.add(full);
    pairs.push(full);
  }

  // Pass 2: fill remaining with unique full names; avoid stacking same surname early.
  let guard = 0;
  while (pairs.length < count && guard < count * 40) {
    const i = pairs.length;
    const firstIdx = (i * 13 + nameOffset * 9 + guard) % FIRST.length;
    const lastIdx = (i * 17 + nameOffset * 11 + guard * 3) % LAST.length;
    const { last, full } = pick(firstIdx, lastIdx);
    guard += 1;
    if (usedFull.has(full)) continue;
    // Prefer surnames not used in the last 8 names so Top board stays varied.
    const recent = pairs.slice(-8).map((p) => p.split(" ").slice(-1)[0]!);
    if (recent.includes(last) && guard < count * 20) continue;
    usedFull.add(full);
    usedLast.add(last);
    pairs.push(full);
  }

  return pairs;
}

export function ensureSeedStudentsForCycle(
  db: SeedDb,
  cycle: SeedCycle,
  count = SEED_STUDENTS_PER_CYCLE,
  nameOffset = 0,
): { students: number; results: number; rebuilt: boolean } {
  const colleges = privateTgApColleges(db);
  if (!colleges.length) return { students: 0, results: 0, rebuilt: false };

  const ranked = rankedColleges(colleges);
  const prefix = seedEmailPrefix(cycle.slug);
  const allCycleSeeds = db.students.filter((s) => s.isSeed && isCycleSeedEmail(s.email, cycle.slug));
  let existingSeeds = allCycleSeeds.filter((s) => s.email.startsWith(prefix));
  const stale = allCycleSeeds.filter((s) => !s.email.startsWith(prefix));
  const thin = existingSeeds.length > 0 && maxStudentsPerCollege(existingSeeds) <= 2;
  let rebuilt = false;

  if (stale.length || thin || existingSeeds.length < count) {
    if (stale.length || thin || existingSeeds.length > 0) {
      wipeCycleSeeds(db, cycle, allCycleSeeds);
      existingSeeds = [];
      rebuilt = true;
    }
  }

  if (existingSeeds.length >= count) {
    let added = 0;
    for (let i = 0; i < count; i += 1) {
      const s = existingSeeds[i]!;
      if (db.results.some((r) => r.cycleId === cycle.id && r.studentId === s.id)) continue;
      db.results.push(makeResult(cycle.id, s, seededScore(i)));
      added += 1;
    }
    return { students: existingSeeds.length, results: added, rebuilt };
  }

  const now = new Date().toISOString();
  const names = uniqueSeedNames(count, nameOffset);
  let created = 0;
  for (let i = existingSeeds.length; i < count; i += 1) {
    const college = collegeForSeedIndex(ranked, i, nameOffset);
    const student: SeedStudent = {
      id: json.newId(),
      publicId: `CS-S${String(i + 1 + nameOffset).padStart(3, "0")}`,
      name: names[i] || `${FIRST[i % FIRST.length]} ${LAST[i % LAST.length]}`,
      email: `${prefix}${i + 1}@cybersync.local`,
      phone: `9000000${String(100 + i + nameOffset).slice(-3)}`,
      collegeId: college.id,
      degree: "B.Tech",
      branch: i % 2 === 0 ? "CSE" : "ECE",
      year: String(2 + (i % 3)),
      city: college.city,
      state: college.state,
      campusCode: "",
      publicVisible: true,
      sessionToken: "",
      isSeed: true,
      createdAt: now,
      updatedAt: now,
    };
    db.students.push(student);
    db.results.push(makeResult(cycle.id, student, seededScore(i)));
    created += 1;
  }
  return { students: created, results: created, rebuilt: rebuilt || created > 0 };
}

function makeResult(cycleId: string, student: SeedStudent, score: number): SeedResult {
  return {
    id: json.newId(),
    cycleId,
    studentId: student.id,
    collegeId: student.collegeId,
    score,
    maxScore: 100,
    percentile: Math.min(99, score),
    durationSec: 1200 + (score % 40) * 12,
    submittedAt: new Date().toISOString(),
  };
}
