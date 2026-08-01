import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { getEnv } from "../config/env.js";

export function ensureDataDir(): string {
  const dir = path.join(getEnv().ROOT, "data", "private");
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

export function filePath(name: string): string {
  return path.join(ensureDataDir(), name);
}

export function readJson<T>(name: string, fallback: T): T {
  const p = filePath(name);
  if (!fs.existsSync(p)) {
    fs.writeFileSync(p, JSON.stringify(fallback, null, 2));
    return structuredClone(fallback);
  }
  try {
    return JSON.parse(fs.readFileSync(p, "utf8")) as T;
  } catch {
    return structuredClone(fallback);
  }
}

export function writeJson(name: string, data: unknown): void {
  fs.writeFileSync(filePath(name), JSON.stringify(data, null, 2));
}

export function newId(bytes = 10): string {
  return crypto.randomBytes(bytes).toString("hex");
}

export type CsvColumn = {
  label: string;
  key?: string;
  value?: (row: any) => unknown;
};

export function toCsv(rows: any[], columns: CsvColumn[]): string {
  const esc = (v: unknown) => {
    const s = String(v ?? "");
    if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
    return s;
  };
  const header = columns.map((c) => esc(c.label)).join(",");
  const body = rows
    .map((row) =>
      columns
        .map((c) => esc(typeof c.value === "function" ? c.value(row) : row[c.key!]))
        .join(","),
    )
    .join("\n");
  return `\uFEFF${header}\n${body}\n`;
}

const DEFAULT_JOBS = [
  {
    id: "bda-fulltime",
    title: "Business Development Associate",
    type: "Full-time",
    openings: 30,
    pay: "₹15,000 / month",
    incentives: "Up to ₹20,000 incentives",
    duration: "Full-time role",
    location: "Madhapur, Hyderabad · Syncpedia",
    badge: "Hiring now",
    accent: "orange",
    active: true,
    highlights: [
      "30 open roles across Syncpedia growth teams",
      "Base ₹15,000 + performance incentives up to ₹20,000",
      "Free certificate in IT and AI/ML included",
    ],
    about: "Drive student and institutional enrollments for Syncpedia courses.",
    requirements: ["Strong communication", "Target-driven", "Graduate preferred"],
    perks: ["Free IT certificate", "Free AI/ML certificate", "Incentive plan"],
  },
  {
    id: "internship-general",
    title: "Syncpedia Internship Program",
    type: "Internship",
    openings: 22,
    pay: "Role-based",
    incentives: "Certificate + mentorship",
    duration: "Flexible · project based",
    location: "Madhapur, Hyderabad · Syncpedia",
    badge: "22 seats",
    accent: "green",
    active: true,
    highlights: ["22 internship seats", "Mentor check-ins", "Completion certificate"],
    about: "Hands-on internship across Syncpedia teams.",
    requirements: ["College student or recent graduate"],
    perks: ["Certificate", "Mentorship"],
  },
  {
    id: "bda-paid-internship",
    title: "Business Development Associate | Paid Internship",
    type: "Paid Internship",
    openings: 12,
    pay: "₹5,000 / month",
    incentives: "Performance bonus eligible",
    duration: "2–3 months",
    location: "Madhapur, Hyderabad · Syncpedia",
    badge: "College students",
    accent: "blue",
    active: true,
    highlights: ["Paid internship for college students", "₹5,000 / month", "2–3 months"],
    about: "Structured paid internship supporting BDA teams.",
    requirements: ["College student"],
    perks: ["Stipend", "LOR"],
  },
  {
    id: "hr-internship",
    title: "HR Internship",
    type: "Unpaid Internship",
    openings: 6,
    pay: "Unpaid",
    incentives: "Certificate + LOR",
    duration: "2–6 months",
    location: "Madhapur, Hyderabad · Syncpedia",
    badge: "6 seats",
    accent: "lime",
    active: true,
    highlights: ["6 HR seats", "Unpaid", "2–6 months"],
    about: "Support Syncpedia People Ops.",
    requirements: ["Interest in HR"],
    perks: ["Certificate", "LOR"],
  },
];

export function seedJobs(): any[] {
  const existing = readJson<any[] | null>("jobs.json", null);
  if (existing && Array.isArray(existing) && existing.length) return existing;
  writeJson("jobs.json", DEFAULT_JOBS);
  return structuredClone(DEFAULT_JOBS);
}

export function seedReels(): any[] {
  const existing = readJson<any[] | null>("reels.json", null);
  if (existing && Array.isArray(existing) && existing.length) return existing;
  const defaults = [
    { id: newId(), name: "Karthikeya", handle: "@syncpedia.learner", url: "", thumbnail: "assets/students/01-b-karthikeya-student.png", active: true },
    { id: newId(), name: "Druthi", handle: "@syncpedia.learner", url: "", thumbnail: "assets/students/12-kunnuru-druthi-lady-student.png", active: true },
    { id: newId(), name: "Akash", handle: "@syncpedia.learner", url: "", thumbnail: "assets/students/03-c-akash-student1.png", active: true },
    { id: newId(), name: "Shivani", handle: "@syncpedia.learner", url: "", thumbnail: "assets/students/16-m-shivani-lady-student.png", active: true },
    { id: newId(), name: "Dileep", handle: "@syncpedia.learner", url: "", thumbnail: "assets/students/06-dileep-student.png", active: true },
    { id: newId(), name: "Mallika", handle: "@syncpedia.learner", url: "", thumbnail: "assets/students/17-mallika-lady-student1.png", active: true },
    { id: newId(), name: "Gowtham", handle: "@syncpedia.learner", url: "", thumbnail: "assets/students/09-gowtham-student.png", active: true },
    { id: newId(), name: "Vinutha", handle: "@syncpedia.learner", url: "", thumbnail: "assets/students/31-y-vinutha-lady-student1.png", active: true },
  ];
  writeJson("reels.json", defaults);
  return defaults;
}
