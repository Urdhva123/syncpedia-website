import * as json from "./json-store.js";

export type JobSource = {
  id: string;
  name: string;
  url: string;
  kind: "careers-page" | "rss" | "partner-feed" | "manual";
  active: boolean;
  notes: string;
  scrapeHow: string;
  lastCheckedAt: string | null;
  createdAt: string;
};

export type ScrapedListing = {
  id: string;
  sourceId: string;
  sourceName: string;
  title: string;
  company: string;
  location: string;
  type: string;
  pay: string;
  url: string;
  tags: string[];
  summary: string;
  status: "pending" | "approved" | "rejected" | "assigned";
  assignedJobId: string | null;
  createdAt: string;
  updatedAt: string;
};

const SOURCES = "job-sources.json";
const LISTINGS = "scraped-jobs.json";

const DEFAULT_SOURCES: JobSource[] = [
  {
    id: "src-syncpedia",
    name: "Syncpedia Careers",
    url: "https://syncpedia.in/students/job-apply",
    kind: "manual",
    active: true,
    notes: "Primary Syncpedia openings — already on the jobs board.",
    scrapeHow:
      "Manual curator: ops posts roles in Admin → Jobs. No external scrape. Roadmap builder pulls these live.",
    lastCheckedAt: null,
    createdAt: new Date().toISOString(),
  },
  {
    id: "src-partner-intern",
    name: "Partner internship board",
    url: "https://example.com/partner-internships",
    kind: "partner-feed",
    active: true,
    notes: "Trusted partner feed for campus internships related to Syncpedia paths.",
    scrapeHow:
      "1) Fetch partner JSON/RSS daily. 2) Normalize title, location, pay, apply URL. 3) Land as Pending listings. 4) Admin assigns → publishes to student Jobs + roadmap.",
    lastCheckedAt: null,
    createdAt: new Date().toISOString(),
  },
  {
    id: "src-public-careers",
    name: "Public careers pages (curated)",
    url: "https://example.com/tech-careers",
    kind: "careers-page",
    active: false,
    notes: "Optional curated public pages. Keep inactive until legal/ops approve.",
    scrapeHow:
      "Only with written permission / public RSS. Parse open roles, tag by skill (AI, full-stack, design), queue for admin assign/reject. Never auto-publish.",
    lastCheckedAt: null,
    createdAt: new Date().toISOString(),
  },
];

const DEFAULT_LISTINGS: ScrapedListing[] = [
  {
    id: "scrape-1",
    sourceId: "src-partner-intern",
    sourceName: "Partner internship board",
    title: "Junior Full-Stack Intern",
    company: "Partner Studio",
    location: "Hyderabad · Hybrid",
    type: "Internship",
    pay: "₹12,000 / month",
    url: "https://example.com/apply/fullstack-intern",
    tags: ["full-stack", "react", "internship"],
    summary: "Build UI tickets and small APIs with mentor review. Good match for Syncpedia full-stack path.",
    status: "pending",
    assignedJobId: null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: "scrape-2",
    sourceId: "src-partner-intern",
    sourceName: "Partner internship board",
    title: "Data Analyst Trainee",
    company: "Growth Labs",
    location: "Remote · India",
    type: "Trainee",
    pay: "Stipend + certificate",
    url: "https://example.com/apply/data-trainee",
    tags: ["data", "sql", "power bi"],
    summary: "SQL + dashboard work for product KPIs. Aligns with Syncpedia data analysis roadmap.",
    status: "pending",
    assignedJobId: null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: "scrape-3",
    sourceId: "src-public-careers",
    sourceName: "Public careers pages (curated)",
    title: "UI/UX Design Intern",
    company: "Product Co",
    location: "Bengaluru",
    type: "Internship",
    pay: "₹15,000 / month",
    url: "https://example.com/apply/ux-intern",
    tags: ["ui", "ux", "figma"],
    summary: "Wireframes and Figma prototypes for a B2C app. Matches UI/UX roadmap.",
    status: "pending",
    assignedJobId: null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

function ensureSources(): JobSource[] {
  const existing = json.readJson<JobSource[] | null>(SOURCES, null);
  if (!existing || !Array.isArray(existing) || !existing.length) {
    json.writeJson(SOURCES, DEFAULT_SOURCES);
    return structuredClone(DEFAULT_SOURCES);
  }
  return existing;
}

function ensureListings(): ScrapedListing[] {
  const existing = json.readJson<ScrapedListing[] | null>(LISTINGS, null);
  if (!existing || !Array.isArray(existing) || !existing.length) {
    json.writeJson(LISTINGS, DEFAULT_LISTINGS);
    return structuredClone(DEFAULT_LISTINGS);
  }
  return existing;
}

export function listJobSources(): JobSource[] {
  return ensureSources();
}

export function saveJobSources(rows: JobSource[]): JobSource[] {
  json.writeJson(SOURCES, rows);
  return rows;
}

export function upsertJobSource(input: Partial<JobSource> & { name: string; url: string }): JobSource {
  const rows = ensureSources();
  const now = new Date().toISOString();
  if (input.id) {
    const idx = rows.findIndex((r) => r.id === input.id);
    if (idx >= 0) {
      rows[idx] = {
        ...rows[idx],
        ...input,
        name: input.name,
        url: input.url,
        kind: (input.kind as JobSource["kind"]) || rows[idx].kind,
        active: input.active !== undefined ? Boolean(input.active) : rows[idx].active,
        notes: input.notes ?? rows[idx].notes,
        scrapeHow: input.scrapeHow ?? rows[idx].scrapeHow,
      };
      json.writeJson(SOURCES, rows);
      return rows[idx];
    }
  }
  const created: JobSource = {
    id: input.id || `src-${json.newId(6)}`,
    name: input.name,
    url: input.url,
    kind: (input.kind as JobSource["kind"]) || "manual",
    active: input.active !== false,
    notes: input.notes || "",
    scrapeHow: input.scrapeHow || "Admin reviews every listing before students see it.",
    lastCheckedAt: null,
    createdAt: now,
  };
  rows.unshift(created);
  json.writeJson(SOURCES, rows);
  return created;
}

export function deleteJobSource(id: string): boolean {
  const rows = ensureSources().filter((r) => r.id !== id);
  json.writeJson(SOURCES, rows);
  return true;
}

export function listScrapedListings(status?: string): ScrapedListing[] {
  const rows = ensureListings();
  if (!status) return rows;
  return rows.filter((r) => r.status === status);
}

export function updateScrapedListing(
  id: string,
  patch: Partial<ScrapedListing>,
): ScrapedListing | null {
  const rows = ensureListings();
  const idx = rows.findIndex((r) => r.id === id);
  if (idx < 0) return null;
  rows[idx] = {
    ...rows[idx],
    ...patch,
    id: rows[idx].id,
    updatedAt: new Date().toISOString(),
  };
  json.writeJson(LISTINGS, rows);
  return rows[idx];
}

/** Simulate a scrape pass: refresh lastChecked + inject a sample pending row if empty queue. */
export function runScrapePass(sourceId?: string): {
  sources: JobSource[];
  added: ScrapedListing[];
} {
  const sources = ensureSources();
  const listings = ensureListings();
  const now = new Date().toISOString();
  const targets = sourceId ? sources.filter((s) => s.id === sourceId) : sources.filter((s) => s.active);
  const added: ScrapedListing[] = [];

  for (const src of targets) {
    src.lastCheckedAt = now;
    if (src.kind === "manual") continue;
    const pendingForSrc = listings.filter((l) => l.sourceId === src.id && l.status === "pending");
    if (pendingForSrc.length >= 3) continue;
    const sample: ScrapedListing = {
      id: `scrape-${json.newId(5)}`,
      sourceId: src.id,
      sourceName: src.name,
      title: `New ${src.name} opening`,
      company: "Partner network",
      location: "India · Remote / Hybrid",
      type: "Internship",
      pay: "Role-based",
      url: src.url,
      tags: ["roadmap", "partner"],
      summary: `Queued from ${src.name}. Review details, then Assign to publish on the student jobs portal.`,
      status: "pending",
      assignedJobId: null,
      createdAt: now,
      updatedAt: now,
    };
    listings.unshift(sample);
    added.push(sample);
  }

  json.writeJson(SOURCES, sources);
  json.writeJson(LISTINGS, listings);
  return { sources, added };
}
