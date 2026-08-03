/**
 * Pull active website Jobs (admin.syncpedia.in Jobs board → Prisma `jobs`)
 * into the community app internship feed.
 */

import type { DbInternshipPosting } from "./communities.functions";

type WebsiteJob = {
  id?: string;
  title?: string;
  type?: string;
  pay?: string;
  duration?: string;
  location?: string;
  about?: string;
  active?: boolean;
  updatedAt?: string | null;
  highlights?: unknown;
  /** Optional cover from admin Jobs board */
  image?: string | null;
  imageUrl?: string | null;
  image_url?: string | null;
};

/** Role covers for admin Jobs when the board has no image field yet */
const JOB_COVERS: Record<string, string> = {
  "bda-fulltime":
    "https://images.unsplash.com/photo-1556761175-b413da4baf72?auto=format&fit=crop&w=1200&q=80",
  "bda-paid-internship":
    "https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=1200&q=80",
  "hr-internship":
    "https://images.unsplash.com/photo-1600880292203-757bb62b4baf?auto=format&fit=crop&w=1200&q=80",
  "internship-general":
    "https://images.unsplash.com/photo-1523240795612-9a054b0db644?auto=format&fit=crop&w=1200&q=80",
};

const DEFAULT_COVER =
  "https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=1200&q=80";

function imageFromJob(job: WebsiteJob): string {
  const raw = String(job.image || job.imageUrl || job.image_url || "").trim();
  if (raw.startsWith("http://") || raw.startsWith("https://") || raw.startsWith("/")) return raw;
  const id = String(job.id || "").trim();
  return JOB_COVERS[id] || DEFAULT_COVER;
}

function apiBase(): string {
  const fromEnv =
    (typeof import.meta !== "undefined" && import.meta.env?.VITE_API_URL) ||
    process.env.VITE_API_URL ||
    process.env.API_URL ||
    "https://api.syncpedia.in";
  return String(fromEnv).replace(/\/$/, "");
}

function stipendFromPay(pay: string): number {
  const digits = String(pay || "").replace(/[^\d]/g, "");
  if (!digits) return 0;
  const n = Number(digits);
  return Number.isFinite(n) ? n : 0;
}

function descriptionFromJob(job: WebsiteJob): string {
  const about = String(job.about || "").trim();
  if (about) return about.slice(0, 2000);
  const highlights = Array.isArray(job.highlights)
    ? job.highlights.map((h) => String(h || "").trim()).filter(Boolean)
    : [];
  if (highlights.length) return highlights.join(" · ").slice(0, 2000);
  return "Syncpedia opening — apply to learn more.";
}

export function mapWebsiteJobToPosting(job: WebsiteJob): DbInternshipPosting | null {
  const id = String(job.id || "").trim();
  const title = String(job.title || "").trim();
  if (!id || !title) return null;
  if (job.active === false) return null;
  return {
    id,
    community_slug: null,
    role: title.slice(0, 120),
    company: "Syncpedia",
    description: descriptionFromJob(job),
    image_url: imageFromJob(job),
    location: String(job.location || "Madhapur, Hyderabad").slice(0, 120),
    mode: String(job.type || "Hybrid").slice(0, 30) || "Hybrid",
    duration: String(job.duration || "").slice(0, 80),
    stipend: stipendFromPay(String(job.pay || "")),
    coins: 0,
    created_at: job.updatedAt ? String(job.updatedAt) : new Date().toISOString(),
    source: "website",
  };
}

export async function fetchWebsiteInternshipPostings(): Promise<DbInternshipPosting[]> {
  try {
    const res = await fetch(`${apiBase()}/api/jobs`, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(8_000),
    });
    if (!res.ok) return [];
    const data = (await res.json()) as { jobs?: WebsiteJob[] };
    const jobs = Array.isArray(data.jobs) ? data.jobs : [];
    return jobs.map(mapWebsiteJobToPosting).filter((p): p is DbInternshipPosting => Boolean(p));
  } catch (err) {
    console.error("[Syncpedia] website jobs fetch failed", err);
    return [];
  }
}

export async function fetchWebsiteInternshipPosting(id: string): Promise<DbInternshipPosting | null> {
  const all = await fetchWebsiteInternshipPostings();
  return all.find((p) => p.id === id) ?? null;
}
