/** Seeded PRNG + fake directories for honeypot portals (never real PII). */

function mulberry32(seed: number) {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

const FIRST = [
  "Aarav", "Vivaan", "Aditya", "Vihaan", "Arjun", "Sai", "Reyansh", "Ayaan", "Krishna", "Ishaan",
  "Ananya", "Aadhya", "Diya", "Pari", "Myra", "Anika", "Sara", "Navya", "Aisha", "Kiara",
  "Rohan", "Kabir", "Dev", "Om", "Yash", "Neha", "Priya", "Isha", "Riya", "Meera",
];
const LAST = [
  "Sharma", "Verma", "Patel", "Reddy", "Nair", "Iyer", "Khan", "Singh", "Das", "Joshi",
  "Gupta", "Mehta", "Chopra", "Malhotra", "Bhat", "Pillai", "Rao", "Kulkarni", "Banerjee", "Ghosh",
];
const COURSES = [
  "Cybersecurity Foundation", "CEHP Pro", "AI & ML", "Data Science", "Full Stack",
  "Cloud DevOps", "UI/UX Design", "Digital Marketing", "Android Dev", "Backend Node",
];
const JOBS = [
  "Business Development Associate", "QA Intern", "Campus Ambassador", "Content Intern",
  "Sales Associate", "Support Desk", "Growth Intern", "HR Coordinator",
];
const CITIES = [
  "Hyderabad", "Bengaluru", "Chennai", "Pune", "Mumbai", "Delhi", "Kochi", "Vizag", "Jaipur", "Indore",
];
const STATUSES = ["New", "Reviewing", "Shortlisted", "Selected", "Rejected", "On hold", "Paid", "Refunded"];

export const HONEYPOT_TOTAL = 10_000;

export type FakeLead = {
  id: string;
  name: string;
  email: string;
  phone: string;
  type: string;
  amount: string;
  city: string;
  course: string;
  status: string;
  ip: string;
  when: string;
};

export type FakeStudent = {
  id: string;
  name: string;
  email: string;
  phone: string;
  course: string;
  progress: number;
  city: string;
  batch: string;
  feeDue: string;
  lastLogin: string;
};

function pick<T>(rng: () => number, arr: T[]): T {
  return arr[Math.floor(rng() * arr.length)]!;
}

function fakePhone(rng: () => number): string {
  // Looks Indian, never a real assigned pattern — starts with 6–9, ends with cute 000x loops
  const a = 6000000000 + Math.floor(rng() * 2999999999);
  const s = String(a);
  return `+91 ${s.slice(0, 5)} ${s.slice(5)}`;
}

function fakeIp(rng: () => number): string {
  return `${10 + Math.floor(rng() * 200)}.${Math.floor(rng() * 255)}.${Math.floor(rng() * 255)}.${Math.floor(rng() * 255)}`;
}

function fakeWhen(rng: () => number, i: number): string {
  const day = 1 + (i % 28);
  const month = 1 + (i % 12);
  const hour = Math.floor(rng() * 24);
  const min = Math.floor(rng() * 60);
  return `2026-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")} ${String(hour).padStart(2, "0")}:${String(min).padStart(2, "0")}`;
}

function fakeAmount(rng: () => number): string {
  const n = [999, 1499, 2499, 4999, 9999, 15999, 24999, 35999, 49999][Math.floor(rng() * 9)]!;
  // cute off-by-one bait
  const bait = n + (rng() > 0.7 ? 1 : 0);
  return `₹${bait.toLocaleString("en-IN")}`;
}

/** Deterministic fake admin CRM row for index 0..9999 */
export function fakeLeadAt(index: number, seed = 0x51c0): FakeLead {
  const rng = mulberry32(seed + index * 9973);
  const first = pick(rng, FIRST);
  const last = pick(rng, LAST);
  const name = `${first} ${last}`;
  const email = `${first.toLowerCase()}.${last.toLowerCase()}${index % 97}@mailtrap.invalid`;
  const types = ["signup", "job_apply", "contact", "payment", "whatsapp", "newsletter", "course_enroll"];
  return {
    id: `HP-A-${String(index + 1).padStart(5, "0")}`,
    name,
    email,
    phone: fakePhone(rng),
    type: pick(rng, types),
    amount: fakeAmount(rng),
    city: pick(rng, CITIES),
    course: pick(rng, COURSES),
    status: pick(rng, STATUSES),
    ip: fakeIp(rng),
    when: fakeWhen(rng, index),
  };
}

/** Deterministic fake student row */
export function fakeStudentAt(index: number, seed = 0x57ed): FakeStudent {
  const rng = mulberry32(seed + index * 7919);
  const first = pick(rng, FIRST);
  const last = pick(rng, LAST);
  return {
    id: `HP-S-${String(index + 1).padStart(5, "0")}`,
    name: `${first} ${last}`,
    email: `${first.toLowerCase()}.${last.toLowerCase()}${index % 91}@learner.invalid`,
    phone: fakePhone(rng),
    course: pick(rng, COURSES),
    progress: Math.floor(rng() * 101),
    city: pick(rng, CITIES),
    batch: `B${2024 + (index % 3)}-${String((index % 24) + 1).padStart(2, "0")}`,
    feeDue: fakeAmount(rng),
    lastLogin: fakeWhen(rng, index),
  };
}

export function sliceFakeLeads(offset: number, limit: number): FakeLead[] {
  const out: FakeLead[] = [];
  const end = Math.min(HONEYPOT_TOTAL, offset + limit);
  for (let i = offset; i < end; i++) out.push(fakeLeadAt(i));
  return out;
}

export function sliceFakeStudents(offset: number, limit: number): FakeStudent[] {
  const out: FakeStudent[] = [];
  const end = Math.min(HONEYPOT_TOTAL, offset + limit);
  for (let i = offset; i < end; i++) out.push(fakeStudentAt(i));
  return out;
}

export const HONEY_TOASTS = [
  "Synced with vault… almost.",
  "Token rotated (demo).",
  "Purged cache in another timeline.",
  "Export queued behind 9,998 other jobs.",
  "OTP sent to a number that doesn’t exist.",
  "Privilege escalated to ‘cute intern’.",
  "Database mirrored to /dev/null.",
  "Session sticky — like peanut butter.",
];

export function honeyToast(n = Date.now()): string {
  return HONEY_TOASTS[n % HONEY_TOASTS.length]!;
}
