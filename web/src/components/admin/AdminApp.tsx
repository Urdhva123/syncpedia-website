"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type ReactNode, type SVGProps } from "react";
import { GoogleSignInButton } from "@/components/auth/GoogleSignInButton";
import {
  AdminAnalyticsPanel,
  type AdminAnalytics,
} from "@/components/admin/AdminAnalyticsPanel";
import { AdminPaymentsPanel } from "@/components/admin/AdminPaymentsPanel";
import {
  AdminRoadmapPanel,
  type AdminRoadmapOverview,
} from "@/components/admin/AdminRoadmapPanel";
import { AdminStudentsPanel } from "@/components/admin/AdminStudentsPanel";
import { AdminCyberSyncPanel } from "@/components/admin/AdminCyberSyncPanel";
import { appsApiBase } from "@/lib/api";
import { openAdminResume } from "@/lib/admin-resume";
import { SITE } from "@/lib/site";
import { useDragScroll } from "@/lib/use-drag-scroll";
import {
  clearAdminSession,
  readAdminSession,
  writeAdminSession,
} from "@/lib/session";

type Tab =
  | "overview"
  | "leads"
  | "mentors"
  | "access"
  | "students"
  | "applications"
  | "jobs"
  | "payments"
  | "roadmap"
  | "scrape"
  | "reels"
  | "marketing"
  | "agents"
  | "community"
  | "cyber";

const TITLES: Record<Tab, [string, string]> = {
  overview: ["Analytics overview", "KPIs · graphs · funnels · revenue bars"],
  leads: ["Leads inbox", "CRM · job applications · access audit below"],
  mentors: ["Mentor applications", "Review mentor applies · status · Excel"],
  access: ["Access log", "Logins · logouts · security alerts · IP"],
  students: ["Students", "Profiles · completeness · resumes on file"],
  applications: ["Leads inbox", "CRM · job applications · access audit below"],
  jobs: ["Jobs & gigs", "Openings for students · gigs for the community app"],
  payments: ["Payments & revenue", "Course purchases · amounts · payment ids"],
  roadmap: ["Career roadmaps", "Enrollments · progress · mock scores"],
  scrape: ["Job sources & scrape", "Sources · how we scrape · assign to students"],
  reels: ["Reels wall", "Upload / edit Instagram reel cards (9:16)"],
  marketing: ["Marketing pulse", "Traffic hotspots · pages to improve"],
  agents: ["Troy agents", "Syncpedia Master · Career Coach · training pack"],
  community: ["Community app", "Courses · events · gigs · quizzes · Hot news"],
  cyber: ["CyberSync", "cyber.syncpedia.in · site content · leads · colleges · questions · cycle"],
};

const TAB_LABELS: Record<Tab, string> = {
  overview: "Overview",
  leads: "Leads",
  mentors: "Mentors",
  access: "Access log",
  students: "Students",
  applications: "Applications",
  jobs: "Jobs",
  payments: "Payments",
  roadmap: "Roadmap",
  scrape: "Scrape",
  reels: "Reels",
  marketing: "Marketing",
  agents: "Agents",
  community: "Community",
  cyber: "CyberSync",
};

/** Sidebar order — Applications live inside Leads; Access log stays its own page at the bottom. */
const NAV_ORDER: Tab[] = [
  "overview",
  "leads",
  "mentors",
  "students",
  "cyber",
  "jobs",
  "payments",
  "roadmap",
  "scrape",
  "reels",
  "marketing",
  "agents",
  "community",
  "access",
];

function resolveAdminTab(raw: string): Tab {
  if (raw === "applications") return "leads";
  if ((NAV_ORDER as string[]).includes(raw) || raw in TITLES) return raw as Tab;
  return "overview";
}

type Lead = {
  id: string;
  name?: string;
  email?: string;
  phone?: string;
  type?: string;
  source?: string;
  jobTitle?: string;
  intent?: string;
  course?: string;
  referrer?: string;
  userAgent?: string;
  status?: string;
  utm?: Record<string, string>;
  details?: unknown;
  createdAt: string;
};

function leadDetails(l: Lead): Record<string, unknown> {
  return l.details && typeof l.details === "object" && !Array.isArray(l.details)
    ? (l.details as Record<string, unknown>)
    : {};
}

function leadFormId(l: Lead): string {
  const d = leadDetails(l);
  return String(d.formId || "");
}

function leadFromPage(l: Lead): string {
  const d = leadDetails(l);
  return String(d.fromPage || d.page || "");
}

function leadSurface(l: Lead): string {
  const d = leadDetails(l);
  return String(d.surface || "").toLowerCase() || "unknown";
}

function surfaceTone(surface: string): "green" | "orange" | "blue" | "ink" {
  if (surface === "app") return "green";
  if (surface === "website") return "orange";
  if (surface === "cyber") return "blue";
  if (surface === "students") return "blue";
  return "ink";
}

function leadSourceUrl(l: Lead): string {
  const d = leadDetails(l);
  return String(d.sourceUrl || "");
}

/** Path / label for the Source column — skip duplicated "app · app ·" prefixes. */
function leadSourceTitle(l: Lead): string {
  const page = leadFromPage(l).trim();
  if (page) return page;
  const surface = leadSurface(l);
  const raw = String(l.source || "").trim();
  if (!raw) return "—";
  const parts = raw
    .split("·")
    .map((p) => p.trim())
    .filter(Boolean);
  const cleaned: string[] = [];
  const seen = new Set<string>();
  for (const p of parts) {
    const key = p.toLowerCase();
    if (key === surface || seen.has(key)) continue;
    seen.add(key);
    cleaned.push(p);
  }
  return cleaned.join(" · ") || surface || "—";
}

function leadClientIp(l: Lead): string {
  const d = leadDetails(l);
  return String(d.clientIp || "");
}

/** Human label when CRM click-tracks have empty name/email/phone. */
function leadDisplayName(l: Lead): string {
  const named = String(l.name || "").trim();
  if (named) return named;
  const type = String(l.type || "").toLowerCase();
  const form = leadFormId(l);
  const course = String(l.course || l.jobTitle || l.intent || "").trim();
  if (type === "whatsapp") {
    if (course) return `WhatsApp · ${course}`;
    if (form.includes("course")) return "WhatsApp · course page";
    return "WhatsApp click";
  }
  if (type === "call") {
    if (course) return `Call · ${course}`;
    return "Call click";
  }
  if (form) {
    return form
      .replace(/[-_]+/g, " ")
      .replace(/\b\w/g, (c) => c.toUpperCase());
  }
  const page = leadFromPage(l);
  if (page) return page;
  return "Anonymous lead";
}

function leadContactLine(l: Lead): string {
  const bits = [l.email, l.phone].map((x) => String(x || "").trim()).filter(Boolean);
  if (bits.length) return bits.join(" · ");
  const form = leadFormId(l);
  const page = leadFromPage(l);
  if (form && page) return `${form} · ${page}`;
  if (form) return form;
  if (page) return page;
  return "No contact submitted";
}

function leadEditHistory(l: Lead): Array<Record<string, unknown>> {
  const d = leadDetails(l);
  return Array.isArray(d.editHistory) ? (d.editHistory as Array<Record<string, unknown>>) : [];
}

const AUDIT_LOG_TYPES = new Set([
  "admin_login",
  "admin_logout",
  "student_login",
  "student_logout",
  "security_alert",
  "login",
]);

function isAuditLogLead(l: Lead): boolean {
  return AUDIT_LOG_TYPES.has(String(l.type || ""));
}

function auditReasons(l: Lead): string {
  const d = leadDetails(l);
  if (Array.isArray(d.reasons)) return d.reasons.map(String).join(", ");
  return String(d.reasons || "");
}

function escapeHtml(s: string): string {
  return String(s || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function leadDetailHtml(l: Lead): string {
  const d = leadDetails(l);
  const utm =
    l.utm && typeof l.utm === "object" && Object.keys(l.utm).length
      ? Object.entries(l.utm)
          .map(([k, v]) => `${k}=${v}`)
          .join(", ")
      : "";
  const sourceUrl = leadSourceUrl(l);
  const history = leadEditHistory(l);
  const rows: [string, string][] = [
    ["Email", String(l.email || "-")],
    ["Phone", String(l.phone || "-")],
    ["Type", String(l.type || "-")],
    ["Surface", leadSurface(l)],
    ["Form ID", leadFormId(l) || "-"],
    ["Source", leadSourceTitle(l)],
    ["Source URL", sourceUrl || "-"],
    ["IP address", leadClientIp(l) || "-"],
    ["Hostname", String(d.hostname || "-")],
    ["From page", String(d.fromPage || "-")],
    ["Page", String(d.page || "-")],
    ["Landing page", String(d.landingPage || "-")],
    ["Channel", String(d.channel || "-")],
    ["Intent / course", `${l.intent || "-"} / ${l.course || "-"}`],
    ["Mentor domain", String(d.domain || "-")],
    ["Experience", String(d.experienceYears || "-")],
    ["Companies", String(d.companies || d.company || "-")],
    ["Prior teaching", String(d.priorTeaching || "-")],
    ["Topic to teach", String(d.topic || "-")],
    ["Company / role", String(d.company || "-")],
    ["LinkedIn / portfolio", String(d.linkedin || "-")],
    ["Twitter / X", String(d.twitter || "-")],
    ["Followers", String(d.followers || "-")],
    ["Motivations", Array.isArray(d.motivations) ? d.motivations.join("; ") : String(d.motivations || "-")],
    ["Teaching mode", String(d.teachingMode || "-")],
    ["Mentor bio", String(d.bio || "-")],
    ["Job", String(l.jobTitle || "-")],
    ["Referrer", String(l.referrer || "-")],
    ["UTM", utm || "-"],
    ["Status", String(l.status || "-")],
    ["When", new Date(l.createdAt).toLocaleString()],
  ];
  const dl = rows
    .map(
      ([dt, dd]) =>
        `<div><dt>${escapeHtml(dt)}</dt><dd>${
          dt === "Source URL" && sourceUrl.startsWith("http")
            ? `<a href="${escapeHtml(sourceUrl)}" target="_blank" rel="noreferrer">${escapeHtml(sourceUrl)}</a>`
            : escapeHtml(dd)
        }</dd></div>`,
    )
    .join("");
  const hist =
    history.length > 0
      ? `<h3 class="script-label" style="margin-top:1rem">Edit history</h3><ul>${history
          .map((h) => {
            const when = h.at ? new Date(String(h.at)).toLocaleString() : "";
            const line = `${when} · ${h.by || "?"} · ${h.from || "?"} → ${h.to || "?"} · ${h.surface || ""}`;
            const url = h.sourceUrl ? String(h.sourceUrl) : "";
            return `<li>${escapeHtml(line)}${
              url
                ? ` · <a href="${escapeHtml(url)}" target="_blank" rel="noreferrer">source</a>`
                : ""
            }</li>`;
          })
          .join("")}</ul>`
      : "";
  return `<p class="script-label">${escapeHtml(l.type || "")}</p><h2>${escapeHtml(leadDisplayName(l))}</h2><dl class="admin-dl">${dl}</dl>${hist}`;
}

type App = {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  jobTitle: string;
  qualification: string;
  college: string;
  availableFrom: string;
  durationPref: string;
  workMode: string;
  status: string;
  city?: string;
  motivation?: string;
  experience?: string;
  experienceLevel?: string;
  fieldOfStudy?: string;
  resumeName?: string;
  joiningDate?: string;
  hearAbout?: string;
  officeOk?: boolean;
  salesBd?: boolean;
  expectedPay?: string;
  createdAt: string;
  updatedBy?: string;
  editHistory?: Array<Record<string, unknown>>;
};

type Job = {
  id: string;
  title: string;
  type: string;
  openings: number;
  pay: string;
  active?: boolean;
  [key: string]: unknown;
};

type Gig = {
  id: string;
  title: string;
  poster?: string;
  location?: string;
  duration?: string;
  pay?: number;
  coins?: number;
  active?: boolean;
};

type Reel = {
  id: string;
  name: string;
  handle?: string;
  url?: string;
  thumbnail?: string;
  updatedAt?: string;
};

function igReelCode(url: string): string {
  const m = String(url || "").match(/instagram\.com\/(?:share\/)?(?:reel|reels|p|tv)\/([A-Za-z0-9_-]+)/i);
  return m ? m[1] : "";
}

function canonicalizeInstagramUrl(url: string): string {
  const code = igReelCode(url);
  if (code) return `https://www.instagram.com/reel/${code}/`;
  return String(url || "").trim().split("#")[0].split("?")[0];
}

function latestReelThumbnail(list: Reel[], excludeId = ""): string {
  const rows = list
    .filter((r) => r.id !== excludeId && String(r.thumbnail || "").trim())
    .slice()
    .sort((a, b) => String(b.updatedAt || "").localeCompare(String(a.updatedAt || "")));
  return String(rows[0]?.thumbnail || "").trim();
}

function autofillReelThumbnail(url: string, list: Reel[], excludeId = ""): string {
  const code = igReelCode(url);
  if (code) return "";
  return latestReelThumbnail(list, excludeId);
}

function adminReelCover(url?: string, thumbnail?: string): string {
  const code = igReelCode(url || "");
  if (code) return `/assets/reels/${encodeURIComponent(code)}.jpg`;
  const raw = String(thumbnail || "").trim();
  if (raw && !/syncpedia-logo|syncpedia-brand-logo/i.test(raw)) {
    return raw.startsWith("http") || raw.startsWith("/") ? raw : `/${raw}`;
  }
  return "";
}

function igMediaThumb(url?: string): string {
  const code = igReelCode(url || "");
  return code ? `https://www.instagram.com/p/${encodeURIComponent(code)}/media/?size=l` : "";
}

function reelUrlKey(url: string): string {
  return igReelCode(url) || String(url || "").trim().toLowerCase();
}

function findDuplicateReel(list: Reel[], url: string, excludeId = ""): Reel | undefined {
  const key = reelUrlKey(url);
  if (!key) return undefined;
  return list.find((r) => r.id !== excludeId && reelUrlKey(r.url || "") === key);
}

const SAFE = "Something went wrong. Please try again shortly.";

function authHeaders(token: string) {
  return {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`,
  };
}

function Icon({ children, ...props }: SVGProps<SVGSVGElement> & { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="18"
      height="18"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.85"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      {children}
    </svg>
  );
}

const NAV_ICONS: Record<Tab, ReactNode> = {
  overview: (
    <Icon>
      <path d="M4 19V5" />
      <path d="M4 19h16" />
      <path d="M8 15v-4" />
      <path d="M12 15V8" />
      <path d="M16 15v-7" />
      <circle cx="18" cy="7" r="2" />
    </Icon>
  ),
  leads: (
    <Icon>
      <path d="M4 5h16v4H4z" />
      <path d="M4 13h10v6H4z" />
      <path d="M16 13h4v6h-4z" />
    </Icon>
  ),
  mentors: (
    <Icon>
      <circle cx="12" cy="8" r="3.5" />
      <path d="M5 20a7 7 0 0 1 14 0" />
      <path d="M16 4l2 2-2 2" />
    </Icon>
  ),
  access: (
    <Icon>
      <rect x="5" y="11" width="14" height="10" rx="2" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
      <circle cx="12" cy="16" r="1.5" />
    </Icon>
  ),
  students: (
    <Icon>
      <circle cx="9" cy="8" r="3" />
      <circle cx="17" cy="9" r="2.5" />
      <path d="M3 19a6 6 0 0 1 12 0" />
      <path d="M14 19a5 5 0 0 1 7 0" />
    </Icon>
  ),
  applications: (
    <Icon>
      <path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2" />
      <rect x="9" y="3" width="6" height="4" rx="1" />
      <path d="M9 12h6" />
      <path d="M9 16h4" />
    </Icon>
  ),
  jobs: (
    <Icon>
      <rect x="3" y="7" width="18" height="13" rx="2" />
      <path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
      <path d="M3 12h18" />
    </Icon>
  ),
  payments: (
    <Icon>
      <rect x="3" y="6" width="18" height="12" rx="2" />
      <path d="M3 10h18" />
      <path d="M7 15h4" />
    </Icon>
  ),
  roadmap: (
    <Icon>
      <path d="M4 19V5" />
      <path d="M4 19h16" />
      <circle cx="8" cy="14" r="2" />
      <circle cx="13" cy="9" r="2" />
      <circle cx="18" cy="12" r="2" />
      <path d="M8 14l5-5 5 3" />
    </Icon>
  ),
  scrape: (
    <Icon>
      <circle cx="11" cy="11" r="7" />
      <path d="M21 21l-4.3-4.3" />
      <path d="M8 11h6" />
      <path d="M11 8v6" />
    </Icon>
  ),
  reels: (
    <Icon>
      <rect x="5" y="3" width="14" height="18" rx="3" />
      <path d="M10 10l5 3-5 3V10z" />
    </Icon>
  ),
  marketing: (
    <Icon>
      <path d="M4 19V5" />
      <path d="M4 19h16" />
      <path d="M8 15v-4" />
      <path d="M12 15V8" />
      <path d="M16 15v-7" />
    </Icon>
  ),
  agents: (
    <Icon>
      <circle cx="12" cy="8" r="3" />
      <path d="M5 19a7 7 0 0 1 14 0" />
      <path d="M19 8h2" />
      <path d="M3 8h2" />
    </Icon>
  ),
  community: (
    <Icon>
      <rect x="4" y="4" width="16" height="16" rx="3" />
      <path d="M8 12h8" />
      <path d="M12 8v8" />
    </Icon>
  ),
  cyber: (
    <Icon>
      <path d="M12 3l7 4v5c0 5-3 8-7 9-4-1-7-4-7-9V7l7-4z" />
      <path d="M9.5 12.5l2 2 3.5-4" />
    </Icon>
  ),
};

function reveal(id: string) {
  window.setTimeout(() => {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, 40);
}

function LeadSourceSwitch({
  value,
  onChange,
  counts,
}: {
  value: string;
  onChange: (next: string) => void;
  counts: { all: number; app: number; website: number };
}) {
  const items = [
    { id: "app", label: "App", count: counts.app },
    { id: "website", label: "Website", count: counts.website },
    { id: "", label: "All", count: counts.all },
  ] as const;
  const idx = items.findIndex((item) => item.id === value);
  return (
    <div className="admin-source-switch" role="tablist" aria-label="App or website leads">
      {idx >= 0 ? (
        <span
          className="admin-source-switch-thumb"
          style={{ transform: `translateX(${idx * 100}%)` }}
        />
      ) : null}
      {items.map((item) => (
        <button
          key={item.id || "all"}
          type="button"
          role="tab"
          aria-selected={value === item.id}
          className={value === item.id ? "is-on" : ""}
          onClick={() => onChange(item.id)}
        >
          {item.label}
          <em>{item.count}</em>
        </button>
      ))}
    </div>
  );
}

function StatCard({
  value,
  label,
  accent = "orange",
  onClick,
  active = false,
}: {
  value: number | string;
  label: string;
  accent?: "orange" | "green" | "ink" | "blue";
  onClick?: () => void;
  active?: boolean;
}) {
  const className =
    `admin-stat admin-stat--${accent}` +
    (onClick ? " is-clickable" : "") +
    (active ? " is-active" : "");
  if (onClick) {
    return (
      <button
        type="button"
        className={className}
        onClick={onClick}
        aria-pressed={active}
        title="Show related records"
      >
        <strong>{value}</strong>
        <span>{label}</span>
      </button>
    );
  }
  return (
    <div className={className}>
      <strong>{value}</strong>
      <span>{label}</span>
    </div>
  );
}

function EmptyState({ title, hint }: { title: string; hint: string }) {
  return (
    <div className="admin-empty">
      <div className="admin-empty-icon" aria-hidden="true">
        <Icon width={28} height={28}>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 8v4" />
          <path d="M12 16h.01" />
        </Icon>
      </div>
      <strong>{title}</strong>
      <p>{hint}</p>
    </div>
  );
}

function StatusPill({
  children,
  tone = "neutral",
  onClick,
  active = false,
}: {
  children: ReactNode;
  tone?: string;
  onClick?: () => void;
  active?: boolean;
}) {
  const className = `admin-pill admin-pill--${tone}` + (onClick ? " is-clickable" : "") + (active ? " is-active" : "");
  if (onClick) {
    return (
      <button
        type="button"
        className={className}
        onClick={(e) => {
          e.stopPropagation();
          onClick();
        }}
        aria-pressed={active}
      >
        {children}
      </button>
    );
  }
  return <span className={className}>{children}</span>;
}

function leadTone(type?: string) {
  switch (type) {
    case "signup":
    case "newsletter":
      return "green";
    case "job_apply":
    case "mentor_apply":
      return "orange";
    case "login":
    case "admin_login":
    case "student_login":
      return "blue";
    case "security_alert":
      return "orange";
    case "admin_logout":
    case "student_logout":
      return "ink";
    case "whatsapp":
    case "call":
      return "green";
    case "troy":
      return "ink";
    default:
      return "neutral";
  }
}

function appTone(status?: string) {
  switch (normalizeAppStatus(status)) {
    case "Selected":
      return "green";
    case "Shortlisted":
      return "orange";
    case "Rejected":
      return "ink";
    case "Reviewing":
      return "blue";
    default:
      return "neutral";
  }
}

const APP_STATUSES = ["New", "Reviewing", "Shortlisted", "Selected", "Rejected"] as const;

function normalizeAppStatus(status?: string): string {
  const s = String(status || "New").trim();
  if (s === "Hired") return "Selected";
  return s || "New";
}

function appStatusLabel(status?: string): string {
  return normalizeAppStatus(status);
}

export function AdminLoginClient() {
  const router = useRouter();
  useEffect(() => {
    if (readAdminSession()) router.replace("/admin/dashboard");
  }, [router]);

  return (
    <div className="admin-page admin-login-page">
      <div className="admin-login-atmosphere" aria-hidden="true" />
      <main className="admin-login-card">
        <div className="admin-login-mark">
          <span className="admin-login-dot" aria-hidden="true" />
          <p className="script-label">admin.syncpedia.in</p>
        </div>
        <h1>Syncpedia</h1>
        <p className="admin-login-sub">
          Sign in with the authorized Syncpedia Gmail only. No password or OTP.
        </p>
        <GoogleSignInButton
          configPath="/api/admin/auth-config"
          authPath="/api/admin/google"
          turnstileAction="admin_google"
          onSuccess={(data) => {
            writeAdminSession(String(data.token), String(data.email));
            router.replace("/admin/dashboard");
          }}
        />
      </main>
    </div>
  );
}

export function AdminDashboardClient() {
  const router = useRouter();
  useDragScroll();
  const [token, setToken] = useState("");
  const [email, setEmail] = useState("");
  const [tab, setTab] = useState<Tab>("overview");
  const [navOpen, setNavOpen] = useState(false);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [apps, setApps] = useState<App[]>([]);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [gigs, setGigs] = useState<Gig[]>([]);
  const [students, setStudents] = useState<
    {
      id?: string;
      studentId?: string;
      email: string;
      name: string;
      phone?: string;
      college?: string;
      passoutYear?: string;
      degree?: string;
      resumeName?: string;
      complete?: boolean;
      createdAt?: string;
    }[]
  >([]);
  const [purchases, setPurchases] = useState<
    {
      id: string;
      email: string;
      name?: string;
      slug: string;
      title?: string;
      orderId?: string;
      paymentId?: string;
      amount: number;
      currency?: string;
      status?: string;
      createdAt: string;
    }[]
  >([]);
  const [analytics, setAnalytics] = useState<AdminAnalytics | null>(null);
  const [analyticsDays, setAnalyticsDays] = useState(30);
  const [analyticsLoading, setAnalyticsLoading] = useState(false);
  const [roadmapOverview, setRoadmapOverview] = useState<AdminRoadmapOverview | null>(null);
  const [roadmapLoading, setRoadmapLoading] = useState(false);
  const [studentQ, setStudentQ] = useState("");
  const [purchaseQ, setPurchaseQ] = useState("");
  const [roadmapQ, setRoadmapQ] = useState("");
  const [appDetailId, setAppDetailId] = useState<string | null>(null);
  const [resumeBusyId, setResumeBusyId] = useState<string | null>(null);
  const [resumeError, setResumeError] = useState("");
  const [jobSources, setJobSources] = useState<
    {
      id: string;
      name: string;
      url: string;
      kind: string;
      active: boolean;
      notes: string;
      scrapeHow: string;
      lastCheckedAt: string | null;
    }[]
  >([]);
  const [scrapedListings, setScrapedListings] = useState<
    {
      id: string;
      sourceName: string;
      title: string;
      company: string;
      location: string;
      type: string;
      pay: string;
      url: string;
      tags: string[];
      summary: string;
      status: string;
      assignedJobId: string | null;
      createdAt: string;
    }[]
  >([]);
  const [scrapeDetailId, setScrapeDetailId] = useState<string | null>(null);
  const [reels, setReels] = useState<Reel[]>([]);
  const [leadQ, setLeadQ] = useState("");
  const [leadType, setLeadType] = useState("");
  const [leadSurfaceFilter, setLeadSurfaceFilter] = useState("");
  const [leadsFocus, setLeadsFocus] = useState<"crm" | "apps">("crm");
  const [scrapeStatus, setScrapeStatus] = useState("");
  const [mentorQ, setMentorQ] = useState("");
  const [mentorStatus, setMentorStatus] = useState("");
  const [accessQ, setAccessQ] = useState("");
  const [accessType, setAccessType] = useState("");
  const [appQ, setAppQ] = useState("");
  const [appStatus, setAppStatus] = useState("");
  const [detail, setDetail] = useState<string | null>(null);
  const [mkt, setMkt] = useState<{
    summary?: Record<string, number>;
    topPages?: { page: string; views: number }[];
    lowPages?: { page: string; views: number }[];
    tips?: string[];
  }>({});
  const [reelDraft, setReelDraft] = useState({
    id: "",
    name: "",
    handle: "",
    url: "",
    thumbnail: "",
  });
  const [reelSaving, setReelSaving] = useState(false);
  const [reelNotice, setReelNotice] = useState("");
  const [reelDup, setReelDup] = useState<Reel | null>(null);
  const reelBusy = useRef(false);
  const [agentMeta, setAgentMeta] = useState<{
    agents?: { id: string; name: string; role: string }[];
    pack?: {
      file: string;
      editable: boolean;
      exists: boolean;
      source: string;
      bytes: number;
    }[];
    troy?: { configured?: boolean };
    prompts?: { masterChars?: number; coachChars?: number; knowledgeChars?: number };
  }>({});
  const [agentFile, setAgentFile] = useState("01-SYNCEDIA-MASTER.md");
  const [agentContent, setAgentContent] = useState("");
  const [agentSource, setAgentSource] = useState("");
  const [agentStatus, setAgentStatus] = useState("");
  const [agentChat, setAgentChat] = useState("");
  const [agentReply, setAgentReply] = useState("");
  const [troyHealth, setTroyHealth] = useState("");

  const loadAll = useCallback(async (tok: string) => {
    const base = appsApiBase();
    const headers = authHeaders(tok);
    const [leadsRes, appsRes, jobsRes, gigsRes, reelsRes, mktRes, sourcesRes, scrapedRes, studentsRes, purchasesRes, roadmapRes] =
      await Promise.all([
        fetch(`${base}/api/admin/leads`, { headers }),
        fetch(`${base}/api/admin/applications`, { headers }),
        fetch(`${base}/api/admin/jobs`, { headers }),
        fetch(`${base}/api/admin/gigs`, { headers }),
        fetch(`${base}/api/admin/reels`, { headers }),
        fetch(`${base}/api/admin/marketing`, { headers }),
        fetch(`${base}/api/admin/job-sources`, { headers }),
        fetch(`${base}/api/admin/scraped-jobs`, { headers }),
        fetch(`${base}/api/admin/students`, { headers }),
        fetch(`${base}/api/admin/purchases`, { headers }),
        fetch(`${base}/api/admin/roadmap/overview`, { headers }),
      ]);
    if ([leadsRes, appsRes, jobsRes, reelsRes].some((r) => r.status === 401)) {
      clearAdminSession();
      router.replace("/admin/login");
      return;
    }
    setLeads(((await leadsRes.json()) as { leads?: Lead[] }).leads || []);
    setApps(((await appsRes.json()) as { applications?: App[] }).applications || []);
    setJobs(((await jobsRes.json()) as { jobs?: Job[] }).jobs || []);
    if (gigsRes.ok) setGigs(((await gigsRes.json()) as { gigs?: Gig[] }).gigs || []);
    setReels(((await reelsRes.json()) as { reels?: Reel[] }).reels || []);
    if (mktRes.ok) setMkt((await mktRes.json()) as typeof mkt);
    if (sourcesRes.ok) {
      setJobSources(((await sourcesRes.json()) as { sources?: typeof jobSources }).sources || []);
    }
    if (scrapedRes.ok) {
      setScrapedListings(
        ((await scrapedRes.json()) as { listings?: typeof scrapedListings }).listings || [],
      );
    }
    if (studentsRes.ok) {
      setStudents(((await studentsRes.json()) as { students?: typeof students }).students || []);
    }
    if (purchasesRes.ok) {
      setPurchases(
        ((await purchasesRes.json()) as { purchases?: typeof purchases }).purchases || [],
      );
    }
    if (roadmapRes.ok) {
      setRoadmapLoading(false);
      setRoadmapOverview((await roadmapRes.json()) as AdminRoadmapOverview);
    } else {
      setRoadmapLoading(false);
    }
  }, [router]);

  const saveReel = useCallback(
    async (allowDuplicate = false) => {
      if (reelBusy.current) return;
      const editing = reelDraft.id.trim();
      const payload = {
        name: reelDraft.name.trim(),
        handle: reelDraft.handle.trim(),
        url: canonicalizeInstagramUrl(reelDraft.url.trim()),
        thumbnail: reelDraft.thumbnail.trim(),
      };
      if (payload.name.length < 2) {
        setReelNotice("Please enter a reel name.");
        return;
      }
      if (!editing && !allowDuplicate && payload.url) {
        const existing = findDuplicateReel(reels, payload.url);
        if (existing) {
          setReelDup(existing);
          return;
        }
      }
      reelBusy.current = true;
      setReelSaving(true);
      setReelNotice("");
      try {
        const res = await fetch(
          editing
            ? `${appsApiBase()}/api/admin/reels/${encodeURIComponent(editing)}`
            : `${appsApiBase()}/api/admin/reels`,
          {
            method: editing ? "PUT" : "POST",
            headers: authHeaders(token),
            body: JSON.stringify({ ...payload, allowDuplicate }),
          },
        );
        const data = (await res.json().catch(() => ({}))) as {
          ok?: boolean;
          reel?: Reel;
          error?: string;
        };
        if (res.status === 409 && data.reel) {
          setReelDup(data.reel);
          return;
        }
        if (!res.ok) {
          setReelNotice(data.error || SAFE);
          return;
        }
        setReelDup(null);
        setReelDraft({ id: "", name: "", handle: "", url: "", thumbnail: "" });
        setReelNotice(editing ? "Updated." : allowDuplicate ? "Duplicate created." : "Created.");
        await loadAll(token);
      } catch {
        setReelNotice(SAFE);
      } finally {
        reelBusy.current = false;
        setReelSaving(false);
      }
    },
    [loadAll, reelDraft, reels, token],
  );

  const loadAnalytics = useCallback(async (tok: string, days: number) => {
    setAnalyticsLoading(true);
    try {
      const res = await fetch(`${appsApiBase()}/api/admin/analytics?days=${days}`, {
        headers: authHeaders(tok),
      });
      if (res.status === 401) {
        clearAdminSession();
        router.replace("/admin/login");
        return;
      }
      if (res.ok) {
        const data = (await res.json()) as AdminAnalytics & { ok?: boolean };
        setAnalytics(data);
      }
    } catch {
      console.error("[Syncpedia] admin analytics");
    } finally {
      setAnalyticsLoading(false);
    }
  }, [router]);

  const loadAgentPackFile = useCallback(async (tok: string, file: string) => {
    const base = appsApiBase();
    const res = await fetch(`${base}/api/admin/agents/pack/${encodeURIComponent(file)}`, {
      headers: authHeaders(tok),
    });
    if (!res.ok) {
      setAgentStatus("Could not load file");
      return;
    }
    const data = (await res.json()) as { content?: string; source?: string };
    setAgentContent(data.content || "");
    setAgentSource(data.source || "");
    setAgentStatus("");
  }, []);

  const loadAgentsMeta = useCallback(async (tok: string) => {
    const base = appsApiBase();
    const [metaRes, healthRes] = await Promise.all([
      fetch(`${base}/api/admin/agents`, { headers: authHeaders(tok) }),
      fetch(`${base}/api/admin/agents/troy/health`, { headers: authHeaders(tok) }),
    ]);
    if (metaRes.ok) setAgentMeta((await metaRes.json()) as typeof agentMeta);
    if (healthRes.ok) {
      const h = (await healthRes.json()) as {
        configured?: boolean;
        reachable?: boolean;
        ok?: boolean;
        detail?: string;
        base?: string;
      };
      const up = h.reachable ?? h.ok;
      setTroyHealth(
        h.configured
          ? up
            ? "Troy connected"
            : "Troy unreachable — using local pack"
          : "Local pack only — Troy not connected",
      );
    }
  }, []);

  useEffect(() => {
    const s = readAdminSession();
    if (!s) {
      router.replace("/admin/login");
      return;
    }
    setToken(s.token);
    setEmail(s.email);
    const hash = location.hash.replace("#", "");
    if (hash) setTab(resolveAdminTab(hash));
    void loadAll(s.token);
  }, [loadAll, router]);

  useEffect(() => {
    if (tab !== "leads") return;
    if (location.hash.replace("#", "") !== "applications") return;
    const t = window.setTimeout(() => {
      document.getElementById("leads-applications")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 120);
    return () => window.clearTimeout(t);
  }, [tab]);

  useEffect(() => {
    setNavOpen(false);
  }, [tab]);

  useEffect(() => {
    if (!token) return;
    void loadAnalytics(token, analyticsDays);
  }, [token, analyticsDays, loadAnalytics]);

  useEffect(() => {
    if (tab !== "agents" || !token) return;
    void loadAgentsMeta(token);
    void loadAgentPackFile(token, agentFile);
  }, [tab, token, agentFile, loadAgentsMeta, loadAgentPackFile]);

  const filteredLeads = leads.filter((l) => {
    if (l.type === "mentor_apply" || isAuditLogLead(l) || l.type === "pageview") return false;
    if (leadType === "contact_newsletter") {
      if (l.type !== "contact" && l.type !== "newsletter") return false;
    } else if (leadType && l.type !== leadType) {
      return false;
    }
    if (leadSurfaceFilter) {
      const s = leadSurface(l);
      if (leadSurfaceFilter === "unknown") {
        if (s !== "unknown") return false;
      } else if (s !== leadSurfaceFilter) {
        return false;
      }
    }
    if (!leadQ) return true;
    const d = leadDetails(l);
    const hay =
      `${l.name} ${l.email} ${l.phone} ${l.source} ${l.jobTitle} ${l.type} ${d.formId || ""} ${d.fromPage || ""} ${d.page || ""} ${d.surface || ""} ${d.sourceUrl || ""} ${d.clientIp || ""} ${l.course || ""}`.toLowerCase();
    return hay.includes(leadQ.toLowerCase());
  });

  const mentorLeads = leads.filter((l) => {
    if (l.type !== "mentor_apply") return false;
    if (mentorStatus) {
      const s = String(l.status || "New").trim() || "New";
      if (mentorStatus === "shortlisted_selected") {
        if (s !== "Shortlisted" && s !== "Selected") return false;
      } else if (s !== mentorStatus) {
        return false;
      }
    }
    if (!mentorQ) return true;
    const d = leadDetails(l);
    const hay =
      `${l.name} ${l.email} ${l.phone} ${d.domain || ""} ${d.topic || ""} ${d.companies || ""} ${d.linkedin || ""} ${d.teachingMode || ""} ${d.clientIp || ""} ${l.course || ""} ${l.status || ""}`.toLowerCase();
    return hay.includes(mentorQ.toLowerCase());
  });

  const accessLogs = leads.filter((l) => {
    if (!isAuditLogLead(l)) return false;
    if (accessType === "logins") {
      if (!["admin_login", "student_login", "login"].includes(String(l.type || ""))) return false;
    } else if (accessType === "logouts") {
      if (!["admin_logout", "student_logout"].includes(String(l.type || ""))) return false;
    } else if (accessType && l.type !== accessType) {
      return false;
    }
    if (!accessQ) return true;
    const d = leadDetails(l);
    const reasons = auditReasons(l);
    const hay = `${l.name} ${l.email} ${l.type} ${d.clientIp || ""} ${l.status || ""} ${reasons} ${d.surface || ""}`.toLowerCase();
    return hay.includes(accessQ.toLowerCase());
  });

  const accessCounts = leads
    .filter(isAuditLogLead)
    .reduce(
      (acc, l) => {
        acc[l.type || "other"] = (acc[l.type || "other"] || 0) + 1;
        acc.total += 1;
        return acc;
      },
      { total: 0 } as Record<string, number>,
    );

  const mentorCounts = leads
    .filter((l) => l.type === "mentor_apply")
    .reduce(
      (acc, l) => {
        const s = String(l.status || "New").trim() || "New";
        acc[s] = (acc[s] || 0) + 1;
        acc.total += 1;
        return acc;
      },
      { total: 0 } as Record<string, number>,
    );

  const crmLeads = leads.filter(
    (l) => l.type !== "mentor_apply" && !isAuditLogLead(l) && l.type !== "pageview",
  );

  const surfaceCounts = crmLeads.reduce(
    (acc, l) => {
      const s = leadSurface(l);
      acc[s] = (acc[s] || 0) + 1;
      return acc;
    },
    {} as Record<string, number>,
  );

  const scopedCrmLeads = crmLeads.filter((l) => {
    if (!leadSurfaceFilter) return true;
    const s = leadSurface(l);
    if (leadSurfaceFilter === "unknown") return s === "unknown";
    return s === leadSurfaceFilter;
  });

  const leadCounts = scopedCrmLeads.reduce(
    (acc, l) => {
      acc[l.type || "other"] = (acc[l.type || "other"] || 0) + 1;
      acc.total += 1;
      return acc;
    },
    { total: 0 } as Record<string, number>,
  );

  const filteredApps = apps.filter((a) => {
    const hay = `${a.fullName} ${a.email} ${a.phone} ${a.jobTitle} ${a.college || ""} ${a.fieldOfStudy || ""} ${a.resumeName || ""}`.toLowerCase();
    if (appQ && !hay.includes(appQ.toLowerCase())) return false;
    if (appStatus) {
      const current = normalizeAppStatus(a.status);
      if (current !== appStatus) return false;
    }
    return true;
  });

  const appCounts = apps.reduce(
    (acc, a) => {
      const s = normalizeAppStatus(a.status);
      acc[s] = (acc[s] || 0) + 1;
      acc.total += 1;
      return acc;
    },
    { total: 0 } as Record<string, number>,
  );

  async function patchAppStatus(id: string, status: string) {
    const res = await fetch(`${appsApiBase()}/api/admin/applications/${id}`, {
      method: "PATCH",
      headers: authHeaders(token),
      body: JSON.stringify({
        status,
        surface: "admin",
        hostname: typeof window !== "undefined" ? window.location.hostname : "admin.syncpedia.in",
        sourceUrl:
          typeof window !== "undefined"
            ? `${window.location.origin}${window.location.pathname}#leads`
            : "https://admin.syncpedia.in/#leads",
      }),
    });
    if (!res.ok) {
      console.error("[Syncpedia] application status");
      alert(SAFE);
      return;
    }
    await loadAll(token);
  }

  async function patchMentorStatus(id: string, status: string) {
    const res = await fetch(`${appsApiBase()}/api/admin/leads/${encodeURIComponent(id)}`, {
      method: "PATCH",
      headers: authHeaders(token),
      body: JSON.stringify({
        status,
        surface: "admin",
        hostname: typeof window !== "undefined" ? window.location.hostname : "admin.syncpedia.in",
        sourceUrl:
          typeof window !== "undefined"
            ? `${window.location.origin}${window.location.pathname}#mentors`
            : "https://admin.syncpedia.in/#mentors",
      }),
    });
    if (!res.ok) {
      console.error("[Syncpedia] mentor lead status");
      alert(SAFE);
      return;
    }
    await loadAll(token);
  }

  async function viewAppResume(id: string, fileName?: string) {
    setResumeError("");
    setResumeBusyId(id);
    try {
      await openAdminResume(
        `/api/admin/applications/${encodeURIComponent(id)}/resume`,
        token,
        fileName,
      );
    } catch {
      setResumeError("Could not open that resume. Please try again.");
    } finally {
      setResumeBusyId(null);
    }
  }

  if (!token) {
    return (
      <div className="admin-page admin-dash app-admin">
        <div className="admin-boot">
          <span className="admin-boot-pulse" aria-hidden="true" />
          <p>Checking admin session…</p>
        </div>
      </div>
    );
  }

  const [title, sub] = TITLES[tab];

  return (
    <div className="admin-page admin-dash app-admin">
      {navOpen ? (
        <button
          type="button"
          className="app-side-scrim"
          aria-label="Close menu"
          onClick={() => setNavOpen(false)}
        />
      ) : null}

      <div className={`app-shell${navOpen ? " is-nav-open" : ""}`}>
        <aside className={`app-side${navOpen ? " is-open" : ""}`}>
          <div className="app-side-brand">
            <span className="app-side-mark" aria-hidden="true">
              S
            </span>
            <div>
              <p className="script-label">admin.syncpedia.in</p>
              <strong className="app-brand">Syncpedia</strong>
            </div>
          </div>

          <nav className="app-nav" aria-label="Admin sections">
            {NAV_ORDER.map((t) => (
              <button
                key={t}
                type="button"
                className={tab === t ? "is-active" : ""}
                onClick={() => {
                  setTab(t);
                  history.replaceState(null, "", `#${t}`);
                }}
              >
                <span className="app-nav-ico">{NAV_ICONS[t]}</span>
                <span>{TAB_LABELS[t]}</span>
              </button>
            ))}
          </nav>

          <div className="app-side-foot">
            <span className="app-side-email" title={email}>
              {email}
            </span>
            <button
              type="button"
              className="app-side-logout"
              onClick={() => {
                void (async () => {
                  try {
                    await fetch(`${appsApiBase()}/api/admin/logout`, {
                      method: "POST",
                      headers: authHeaders(token),
                    });
                  } catch {
                    /* best-effort */
                  }
                  clearAdminSession();
                  router.replace("/admin/login");
                })();
              }}
            >
              Log out
            </button>
          </div>
        </aside>

        <main className="app-main">
          <header className="app-top">
            <div className="app-top-copy">
              <button
                type="button"
                className="app-menu-btn"
                aria-label="Open menu"
                aria-expanded={navOpen}
                onClick={() => setNavOpen((v) => !v)}
              >
                <span />
                <span />
                <span />
              </button>
              <div>
                <h1>{title}</h1>
                <p>{sub}</p>
                {tab === "leads" ? (
                  <LeadSourceSwitch
                    value={leadSurfaceFilter}
                    onChange={(next) => {
                      setLeadSurfaceFilter(next);
                      setLeadsFocus("crm");
                      history.replaceState(null, "", "#leads");
                      reveal("leads-crm-table");
                    }}
                    counts={{
                      all: crmLeads.length,
                      app: surfaceCounts.app || 0,
                      website: surfaceCounts.website || 0,
                    }}
                  />
                ) : null}
              </div>
            </div>
            <div className="app-top-actions">
              <button type="button" className="button button-dark" onClick={() => void loadAll(token)}>
                Refresh
              </button>
              {tab === "cyber" ? (
                <a className="button button-orange" href="https://cyber.syncpedia.in/" target="_blank" rel="noreferrer">
                  Open CyberSync
                </a>
              ) : null}
              {tab === "leads" ? (
                <button
                  type="button"
                  className="button button-orange"
                  onClick={async () => {
                    const res = await fetch(`${appsApiBase()}/api/admin/leads/export`, {
                      headers: authHeaders(token),
                    });
                    if (!res.ok) return;
                    const blob = await res.blob();
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement("a");
                    a.href = url;
                    a.download = "syncpedia-leads.csv";
                    a.click();
                    URL.revokeObjectURL(url);
                  }}
                >
                  Download Excel
                </button>
              ) : null}
              {tab === "mentors" ? (
                <button
                  type="button"
                  className="button button-orange"
                  onClick={async () => {
                    const res = await fetch(
                      `${appsApiBase()}/api/admin/leads/export?type=mentor_apply`,
                      { headers: authHeaders(token) },
                    );
                    if (!res.ok) return;
                    const blob = await res.blob();
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement("a");
                    a.href = url;
                    a.download = "syncpedia-mentor-leads.csv";
                    a.click();
                    URL.revokeObjectURL(url);
                  }}
                >
                  Download Excel
                </button>
              ) : null}
              {tab === "access" ? (
                <button
                  type="button"
                  className="button button-orange"
                  onClick={async () => {
                    const res = await fetch(
                      `${appsApiBase()}/api/admin/leads/export?bucket=access`,
                      { headers: authHeaders(token) },
                    );
                    if (!res.ok) return;
                    const blob = await res.blob();
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement("a");
                    a.href = url;
                    a.download = "syncpedia-access-log.csv";
                    a.click();
                    URL.revokeObjectURL(url);
                  }}
                >
                  Download Excel
                </button>
              ) : null}
            </div>
          </header>

          {tab === "overview" ? (
            <AdminAnalyticsPanel
              data={analytics}
              days={analyticsDays}
              onDaysChange={setAnalyticsDays}
              loading={analyticsLoading}
              onOpenTab={(next) => {
                const t = resolveAdminTab(next);
                setTab(t);
                history.replaceState(null, "", `#${next === "applications" ? "leads" : t}`);
                if (next === "applications") {
                  setLeadsFocus("apps");
                  window.setTimeout(() => reveal("leads-applications"), 120);
                } else if (next === "leads") {
                  setLeadsFocus("crm");
                }
              }}
            />
          ) : null}

          {tab === "students" ? (
            <AdminStudentsPanel
              students={students}
              query={studentQ}
              onQuery={setStudentQ}
              token={token}
            />
          ) : null}

          {tab === "cyber" ? <AdminCyberSyncPanel token={token} /> : null}

          {tab === "payments" ? (
            <AdminPaymentsPanel purchases={purchases} query={purchaseQ} onQuery={setPurchaseQ} />
          ) : null}

          {tab === "roadmap" ? (
            <AdminRoadmapPanel
              data={roadmapOverview}
              loading={roadmapLoading}
              query={roadmapQ}
              onQuery={setRoadmapQ}
            />
          ) : null}

          {tab === "leads" ? (
            <section className="app-panel is-active admin-panel-pro">
              <div className="admin-leads-block">
                <div className="admin-leads-block-head">
                  <div>
                    <p className="script-label">CRM</p>
                    <h3>
                      {leadType === "signup"
                        ? "Signups"
                        : leadType === "job_apply"
                          ? "Job applies"
                          : leadType === "contact_newsletter"
                            ? "Contact / newsletter"
                            : leadType
                              ? leadType.replace(/_/g, " ")
                              : leadSurfaceFilter === "app"
                                ? "App leads"
                                : leadSurfaceFilter === "website"
                                  ? "Website leads"
                                  : "All leads"}
                    </h3>
                  </div>
                </div>
              <div className="admin-stats admin-stats--swap" key={`stats-${leadSurfaceFilter}`}>
                <StatCard
                  value={leadCounts.total}
                  label="Total leads"
                  accent="orange"
                  active={leadsFocus === "crm" && !leadType}
                  onClick={() => {
                    setLeadsFocus("crm");
                    setLeadType("");
                    history.replaceState(null, "", "#leads");
                    reveal("leads-crm-table");
                  }}
                />
                <StatCard
                  value={leadCounts.signup || 0}
                  label="Signups"
                  accent="green"
                  active={leadsFocus === "crm" && leadType === "signup"}
                  onClick={() => {
                    setLeadsFocus("crm");
                    setLeadType("signup");
                    history.replaceState(null, "", "#leads");
                    reveal("leads-crm-table");
                  }}
                />
                <StatCard
                  value={leadCounts.job_apply || 0}
                  label="Job applies"
                  accent="ink"
                  active={leadsFocus === "crm" && leadType === "job_apply"}
                  onClick={() => {
                    setLeadsFocus("crm");
                    setLeadType("job_apply");
                    history.replaceState(null, "", "#leads");
                    reveal("leads-crm-table");
                  }}
                />
                <StatCard
                  value={(leadCounts.contact || 0) + (leadCounts.newsletter || 0)}
                  label="Contact / newsletter"
                  accent="blue"
                  active={leadsFocus === "crm" && leadType === "contact_newsletter"}
                  onClick={() => {
                    setLeadsFocus("crm");
                    setLeadType("contact_newsletter");
                    history.replaceState(null, "", "#leads");
                    reveal("leads-crm-table");
                  }}
                />
                <StatCard
                  value={(leadCounts.cybersync_register || 0) + (leadCounts.cybersync_partner || 0)}
                  label="CyberSync"
                  accent="orange"
                  active={leadsFocus === "crm" && (leadType.startsWith("cybersync") || leadSurfaceFilter === "cyber")}
                  onClick={() => {
                    setLeadsFocus("crm");
                    setLeadType("");
                    setLeadSurfaceFilter("cyber");
                    history.replaceState(null, "", "#leads");
                    reveal("leads-crm-table");
                  }}
                />
                <StatCard
                  value={appCounts.total}
                  label="Applications"
                  accent="green"
                  active={leadsFocus === "apps"}
                  onClick={() => {
                    setLeadsFocus("apps");
                    history.replaceState(null, "", "#applications");
                    reveal("leads-applications");
                  }}
                />
              </div>
              <div className="admin-filters">
                <input
                  type="search"
                  placeholder="Search name, email, source, URL…"
                  value={leadQ}
                  onChange={(e) => setLeadQ(e.target.value)}
                />
                <select value={leadType} onChange={(e) => setLeadType(e.target.value)}>
                  <option value="">All CRM types</option>
                  <option value="signup">Signups</option>
                  <option value="job_apply">Job applies</option>
                  <option value="contact_newsletter">Contact / newsletter</option>
                  <option value="contact">Contact / admissions</option>
                  <option value="newsletter">Newsletter</option>
                  <option value="whatsapp">WhatsApp</option>
                  <option value="call">Calls</option>
                  <option value="troy">Troy chat</option>
                  <option value="course_enroll">App course enroll</option>
                  <option value="course_interest">Course interest</option>
                  <option value="internship_apply">App internship</option>
                  <option value="cybersync_register">CyberSync exam register</option>
                  <option value="cybersync_partner">CyberSync college partner</option>
                </select>
                <select
                  value={leadSurfaceFilter}
                  onChange={(e) => setLeadSurfaceFilter(e.target.value)}
                  aria-label="Filter by surface"
                >
                  <option value="">All surfaces</option>
                  <option value="website">Website</option>
                  <option value="app">App</option>
                  <option value="cyber">CyberSync</option>
                  <option value="students">Students</option>
                  <option value="admin">Admin</option>
                  <option value="unknown">Unknown</option>
                </select>
              </div>
              <div className="admin-table-wrap" id="leads-crm-table">
                {filteredLeads.length ? (
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Lead</th>
                        <th>Type</th>
                        <th>Surface</th>
                        <th>IP</th>
                        <th>Form</th>
                        <th>Source / URL</th>
                        <th>Job / Intent</th>
                        <th>When</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredLeads.map((l) => {
                        const srcUrl = leadSourceUrl(l);
                        const surface = leadSurface(l);
                        const ip = leadClientIp(l);
                        return (
                        <tr key={l.id} onClick={() => setDetail(leadDetailHtml(l))}>
                          <td className="admin-lead-cell">
                            <strong title={leadDisplayName(l)}>{leadDisplayName(l)}</strong>
                            <small title={leadContactLine(l)}>{leadContactLine(l)}</small>
                            {l.course || l.jobTitle ? (
                              <em className="admin-lead-meta">{l.jobTitle || l.course}</em>
                            ) : null}
                          </td>
                          <td>
                            <StatusPill tone={leadTone(l.type)}>{l.type || "other"}</StatusPill>
                          </td>
                          <td>
                            <StatusPill
                              tone={surfaceTone(surface)}
                              active={leadSurfaceFilter === surface}
                              onClick={() => {
                                setLeadSurfaceFilter(leadSurfaceFilter === surface ? "" : surface);
                              }}
                            >
                              {surface}
                            </StatusPill>
                          </td>
                          <td>
                            <code className="admin-form-id" title={ip || undefined}>{ip || "—"}</code>
                          </td>
                          <td>
                            <code className="admin-form-id" title={leadFormId(l) || undefined}>
                              {leadFormId(l) || "—"}
                            </code>
                          </td>
                          <td className="admin-source-cell">
                            <strong className="admin-source-line" title={leadSourceTitle(l)}>
                              {leadSourceTitle(l)}
                            </strong>
                            {srcUrl ? (
                              <small className="admin-table-muted" title={srcUrl}>
                                <a
                                  href={srcUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  {srcUrl.replace(/^https?:\/\//, "")}
                                </a>
                              </small>
                            ) : null}
                          </td>
                          <td title={String(l.jobTitle || l.intent || l.course || "")}>
                            {l.jobTitle || l.intent || l.course || "-"}
                          </td>
                          <td className="admin-table-muted">{new Date(l.createdAt).toLocaleString()}</td>
                        </tr>
                        );
                      })}
                    </tbody>
                  </table>
                ) : (
                  <EmptyState
                    title={leadType || leadSurfaceFilter ? "No leads in this list" : "No leads yet"}
                    hint={
                      leadType || leadSurfaceFilter
                        ? "This filter is empty. Click Total leads and All surfaces to see every CRM lead."
                        : "Signups, applies, and chats land here. Job applications and access audit are further down this page."
                    }
                  />
                )}
              </div>
              </div>

              <div className="admin-leads-block" id="leads-applications">
                <div className="admin-leads-block-head">
                  <div>
                    <p className="script-label">Hiring</p>
                    <h3>Job applications</h3>
                  </div>
                </div>
                {resumeError ? <p className="admin-inline-error">{resumeError}</p> : null}
                <div className="admin-stats">
                  <StatCard
                    value={appCounts.total}
                    label="Total apps"
                    accent="orange"
                    active={leadsFocus === "apps" && !appStatus}
                    onClick={() => {
                      setLeadsFocus("apps");
                      setAppStatus("");
                      reveal("leads-applications");
                    }}
                  />
                  <StatCard
                    value={appCounts.New || 0}
                    label="New"
                    accent="blue"
                    active={leadsFocus === "apps" && appStatus === "New"}
                    onClick={() => {
                      setLeadsFocus("apps");
                      setAppStatus("New");
                      reveal("leads-applications");
                    }}
                  />
                  <StatCard
                    value={appCounts.Selected || 0}
                    label="Selected"
                    accent="green"
                    active={leadsFocus === "apps" && appStatus === "Selected"}
                    onClick={() => {
                      setLeadsFocus("apps");
                      setAppStatus("Selected");
                      reveal("leads-applications");
                    }}
                  />
                  <StatCard
                    value={appCounts.Rejected || 0}
                    label="Rejected"
                    accent="ink"
                    active={leadsFocus === "apps" && appStatus === "Rejected"}
                    onClick={() => {
                      setLeadsFocus("apps");
                      setAppStatus("Rejected");
                      reveal("leads-applications");
                    }}
                  />
                </div>
                <div className="admin-filters">
                  <input
                    type="search"
                    placeholder="Search applicants…"
                    value={appQ}
                    onChange={(e) => setAppQ(e.target.value)}
                  />
                  <select value={appStatus} onChange={(e) => setAppStatus(e.target.value)}>
                    <option value="">All statuses</option>
                    {APP_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="admin-apps-stack">
                  {filteredApps.length ? (
                    filteredApps.map((a) => {
                      const status = normalizeAppStatus(a.status);
                      return (
                        <article key={a.id} className={`admin-app-card is-${appTone(status)}`}>
                          <div className="admin-app-card-main">
                            <button
                              type="button"
                              className="admin-app-open"
                              onClick={() => setAppDetailId(a.id)}
                            >
                              <strong>{a.fullName}</strong>
                              <span>
                                {a.jobTitle}
                                {a.email ? ` · ${a.email}` : ""}
                              </span>
                              <small>
                                {a.qualification || "—"}
                                {a.experienceLevel || a.experience ? ` · ${a.experienceLevel || a.experience}` : ""}
                                {a.resumeName ? ` · ${a.resumeName}` : ""}
                                {" · "}
                                {new Date(a.createdAt).toLocaleString()}
                              </small>
                            </button>
                            <span className={`admin-pill admin-pill--${appTone(status)}`}>
                              {appStatusLabel(status)}
                            </span>
                          </div>
                          <div className="admin-app-actions">
                            {a.resumeName ? (
                              <button
                                type="button"
                                className="admin-resume-btn"
                                disabled={resumeBusyId === a.id}
                                onClick={() => void viewAppResume(a.id, a.resumeName)}
                              >
                                {resumeBusyId === a.id ? "Opening…" : "View resume"}
                              </button>
                            ) : null}
                            <button
                              type="button"
                              className={`admin-app-action is-select${status === "Selected" ? " is-on" : ""}`}
                              onClick={() => void patchAppStatus(a.id, "Selected")}
                            >
                              Selected
                            </button>
                            <button
                              type="button"
                              className={`admin-app-action is-reject${status === "Rejected" ? " is-on" : ""}`}
                              onClick={() => void patchAppStatus(a.id, "Rejected")}
                            >
                              Rejected
                            </button>
                            <select
                              className={`admin-status admin-status--${appTone(status)}`}
                              value={status}
                              aria-label={`Status for ${a.fullName}`}
                              onChange={(e) => void patchAppStatus(a.id, e.target.value)}
                            >
                              {APP_STATUSES.map((s) => (
                                <option key={s} value={s}>
                                  {s}
                                </option>
                              ))}
                            </select>
                          </div>
                        </article>
                      );
                    })
                  ) : (
                    <EmptyState
                      title="No applications yet"
                      hint="Incoming job applications appear here. Use Selected or Rejected to update the student."
                    />
                  )}
                </div>
              </div>

              <div className="admin-leads-block" id="leads-access">
                <div className="admin-leads-block-head">
                  <div>
                    <p className="script-label">Security</p>
                    <h3>Access audit (preview)</h3>
                  </div>
                  <button
                    type="button"
                    className="button button-dark"
                    onClick={() => {
                      setTab("access");
                      history.replaceState(null, "", "#access");
                    }}
                  >
                    Open Access log page
                  </button>
                </div>
                <div className="admin-stats">
                  <StatCard
                    value={accessCounts.total}
                    label="Audit events"
                    accent="ink"
                    onClick={() => {
                      setAccessType("");
                      setTab("access");
                      history.replaceState(null, "", "#access");
                    }}
                  />
                  <StatCard
                    value={(accessCounts.admin_login || 0) + (accessCounts.student_login || 0) + (accessCounts.login || 0)}
                    label="Logins"
                    accent="orange"
                    onClick={() => {
                      setAccessType("logins");
                      setTab("access");
                      history.replaceState(null, "", "#access");
                    }}
                  />
                  <StatCard
                    value={accessCounts.security_alert || 0}
                    label="Security alerts"
                    accent="green"
                    onClick={() => {
                      setAccessType("security_alert");
                      setTab("access");
                      history.replaceState(null, "", "#access");
                    }}
                  />
                </div>
                <div className="admin-table-wrap">
                  {accessLogs.length ? (
                    <table className="admin-table">
                      <thead>
                        <tr>
                          <th>User</th>
                          <th>Event</th>
                          <th>IP</th>
                          <th>Status</th>
                          <th>When</th>
                        </tr>
                      </thead>
                      <tbody>
                        {accessLogs.slice(0, 12).map((l) => (
                          <tr key={l.id} onClick={() => setDetail(leadDetailHtml(l))}>
                            <td>
                              <strong>{l.name || "-"}</strong>
                              <small>{l.email || "-"}</small>
                            </td>
                            <td>
                              <StatusPill tone={leadTone(l.type)}>{l.type || "—"}</StatusPill>
                            </td>
                            <td>
                              <code className="admin-form-id">{leadClientIp(l) || "—"}</code>
                            </td>
                            <td>
                              <StatusPill
                                tone={
                                  l.type === "security_alert"
                                    ? "orange"
                                    : l.status === "signed_out"
                                      ? "ink"
                                      : "green"
                                }
                              >
                                {l.status || "—"}
                              </StatusPill>
                            </td>
                            <td className="admin-table-muted">
                              {new Date(l.createdAt).toLocaleString()}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  ) : (
                    <EmptyState
                      title="No access events yet"
                      hint="Logins and security alerts show here. Full history is on the Access log page."
                    />
                  )}
                </div>
              </div>

              {appDetailId
                ? (() => {
                    const a = apps.find((x) => x.id === appDetailId);
                    if (!a) return null;
                    const status = normalizeAppStatus(a.status);
                    return (
                      <>
                        <button
                          type="button"
                          className="admin-detail-scrim"
                          aria-label="Close"
                          onClick={() => setAppDetailId(null)}
                        />
                        <div className="admin-detail" role="dialog" aria-modal="true">
                          <button
                            type="button"
                            className="admin-detail-close"
                            aria-label="Close"
                            onClick={() => setAppDetailId(null)}
                          >
                            ×
                          </button>
                          <p className="script-label">{appStatusLabel(status)}</p>
                          <h2>{a.fullName}</h2>
                          <div className="admin-app-actions" style={{ margin: "12px 0 18px" }}>
                            <button
                              type="button"
                              className={`admin-app-action is-select${status === "Selected" ? " is-on" : ""}`}
                              onClick={() => void patchAppStatus(a.id, "Selected")}
                            >
                              Mark Selected
                            </button>
                            <button
                              type="button"
                              className={`admin-app-action is-reject${status === "Rejected" ? " is-on" : ""}`}
                              onClick={() => void patchAppStatus(a.id, "Rejected")}
                            >
                              Mark Rejected
                            </button>
                          </div>
                          <dl className="admin-dl">
                            <div>
                              <dt>Email</dt>
                              <dd>{a.email}</dd>
                            </div>
                            <div>
                              <dt>Phone</dt>
                              <dd>{a.phone}</dd>
                            </div>
                            <div>
                              <dt>City</dt>
                              <dd>{a.city || "—"}</dd>
                            </div>
                            <div>
                              <dt>Job</dt>
                              <dd>{a.jobTitle}</dd>
                            </div>
                            <div>
                              <dt>Qualification</dt>
                              <dd>{a.qualification}</dd>
                            </div>
                            <div>
                              <dt>College</dt>
                              <dd>{a.college || "—"}</dd>
                            </div>
                            <div>
                              <dt>Field of study</dt>
                              <dd>{a.fieldOfStudy || "—"}</dd>
                            </div>
                            <div>
                              <dt>Experience</dt>
                              <dd>{a.experienceLevel || a.experience || "—"}</dd>
                            </div>
                            <div>
                              <dt>Sales / BD</dt>
                              <dd>{a.salesBd ? "Yes" : "No"}</dd>
                            </div>
                            <div>
                              <dt>Office OK</dt>
                              <dd>{a.officeOk ? "Yes" : "No"}</dd>
                            </div>
                            <div>
                              <dt>Joining date</dt>
                              <dd>{a.joiningDate || a.availableFrom || "—"}</dd>
                            </div>
                            <div>
                              <dt>Expected pay</dt>
                              <dd>{a.expectedPay ? `₹${a.expectedPay}` : "—"}</dd>
                            </div>
                            <div>
                              <dt>Heard about</dt>
                              <dd>{a.hearAbout || "—"}</dd>
                            </div>
                            <div>
                              <dt>Resume</dt>
                              <dd>
                                {a.resumeName ? (
                                  <button
                                    type="button"
                                    className="admin-resume-btn"
                                    disabled={resumeBusyId === a.id}
                                    onClick={() => void viewAppResume(a.id, a.resumeName)}
                                  >
                                    {resumeBusyId === a.id ? "Opening…" : "View resume"}
                                  </button>
                                ) : (
                                  "—"
                                )}
                                {a.resumeName ? <small className="admin-resume-name">{a.resumeName}</small> : null}
                              </dd>
                            </div>
                            <div>
                              <dt>Motivation</dt>
                              <dd>{a.motivation || "—"}</dd>
                            </div>
                            <div>
                              <dt>Submitted</dt>
                              <dd>{new Date(a.createdAt).toLocaleString()}</dd>
                            </div>
                            <div>
                              <dt>Last edited by</dt>
                              <dd>{a.updatedBy || "—"}</dd>
                            </div>
                          </dl>
                          {Array.isArray(a.editHistory) && a.editHistory.length ? (
                            <div style={{ marginTop: "1rem" }}>
                              <p className="script-label">Edit history</p>
                              <ul style={{ margin: "8px 0 0", paddingLeft: "1.1rem", fontSize: 13 }}>
                                {a.editHistory.map((h, i) => {
                                  const when = h.at ? new Date(String(h.at)).toLocaleString() : "";
                                  const url = h.sourceUrl ? String(h.sourceUrl) : "";
                                  return (
                                    <li key={`${a.id}-h-${i}`}>
                                      {when} · {String(h.by || "?")} · {String(h.from || "?")} →{" "}
                                      {String(h.to || "?")} · {String(h.surface || "")}
                                      {url ? (
                                        <>
                                          {" · "}
                                          <a href={url} target="_blank" rel="noreferrer">
                                            source
                                          </a>
                                        </>
                                      ) : null}
                                    </li>
                                  );
                                })}
                              </ul>
                            </div>
                          ) : null}
                        </div>
                      </>
                    );
                  })()
                : null}
            </section>
          ) : null}

          {tab === "mentors" ? (
            <section className="app-panel is-active">
              <div className="admin-stats">
                <StatCard
                  value={mentorCounts.total}
                  label="Mentor applies"
                  accent="orange"
                  active={!mentorStatus}
                  onClick={() => {
                    setMentorStatus("");
                    reveal("mentors-table");
                  }}
                />
                <StatCard
                  value={mentorCounts.New || 0}
                  label="New"
                  accent="blue"
                  active={mentorStatus === "New"}
                  onClick={() => {
                    setMentorStatus("New");
                    reveal("mentors-table");
                  }}
                />
                <StatCard
                  value={mentorCounts.Reviewing || 0}
                  label="Reviewing"
                  accent="ink"
                  active={mentorStatus === "Reviewing"}
                  onClick={() => {
                    setMentorStatus("Reviewing");
                    reveal("mentors-table");
                  }}
                />
                <StatCard
                  value={(mentorCounts.Shortlisted || 0) + (mentorCounts.Selected || 0)}
                  label="Shortlisted / Selected"
                  accent="green"
                  active={mentorStatus === "shortlisted_selected"}
                  onClick={() => {
                    setMentorStatus("shortlisted_selected");
                    reveal("mentors-table");
                  }}
                />
                <StatCard
                  value={mentorCounts.Rejected || 0}
                  label="Rejected"
                  accent="ink"
                  active={mentorStatus === "Rejected"}
                  onClick={() => {
                    setMentorStatus("Rejected");
                    reveal("mentors-table");
                  }}
                />
              </div>
              <div className="admin-filters">
                <input
                  type="search"
                  placeholder="Search name, domain, topic, LinkedIn…"
                  value={mentorQ}
                  onChange={(e) => setMentorQ(e.target.value)}
                />
                <select
                  value={mentorStatus}
                  onChange={(e) => setMentorStatus(e.target.value)}
                  aria-label="Filter mentor status"
                >
                  <option value="">All statuses</option>
                  <option value="shortlisted_selected">Shortlisted / Selected</option>
                  {APP_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <div className="admin-table-wrap" id="mentors-table">
                {mentorLeads.length ? (
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Mentor</th>
                        <th>Domain</th>
                        <th>Experience</th>
                        <th>Mode / topic</th>
                        <th>IP</th>
                        <th>Status</th>
                        <th>When</th>
                      </tr>
                    </thead>
                    <tbody>
                      {mentorLeads.map((l) => {
                        const d = leadDetails(l);
                        const status = String(l.status || "New").trim() || "New";
                        const ip = leadClientIp(l);
                        return (
                          <tr key={l.id} onClick={() => setDetail(leadDetailHtml(l))}>
                            <td>
                              <strong>{l.name || "-"}</strong>
                              <small>
                                {l.email || "-"}
                                <br />
                                {l.phone || ""}
                              </small>
                            </td>
                            <td>{String(d.domain || l.course || "-")}</td>
                            <td>
                              {String(d.experienceYears || "-")}
                              <small className="admin-table-muted">
                                {String(d.companies || d.company || "")}
                              </small>
                            </td>
                            <td>
                              {String(d.teachingMode || "-")}
                              <small className="admin-table-muted">{String(d.topic || "")}</small>
                            </td>
                            <td>
                              <code className="admin-form-id">{ip || "—"}</code>
                            </td>
                            <td onClick={(e) => e.stopPropagation()}>
                              <select
                                className="admin-status-select"
                                value={APP_STATUSES.includes(status as (typeof APP_STATUSES)[number]) ? status : "New"}
                                onChange={(e) => void patchMentorStatus(l.id, e.target.value)}
                                aria-label={`Status for ${l.name || "mentor"}`}
                              >
                                {APP_STATUSES.map((s) => (
                                  <option key={s} value={s}>
                                    {s}
                                  </option>
                                ))}
                              </select>
                              <StatusPill tone={appTone(status)}>{status}</StatusPill>
                            </td>
                            <td className="admin-table-muted">
                              {new Date(l.createdAt).toLocaleString()}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                ) : (
                  <EmptyState
                    title="No mentor applications yet"
                    hint="When someone submits Join as Mentor, their full application lands here."
                  />
                )}
              </div>
            </section>
          ) : null}

          {tab === "access" ? (
            <section className="app-panel is-active">
              <div className="admin-stats">
                <StatCard
                  value={accessCounts.total}
                  label="Audit events"
                  accent="ink"
                  active={!accessType}
                  onClick={() => {
                    setAccessType("");
                    reveal("access-table");
                  }}
                />
                <StatCard
                  value={(accessCounts.admin_login || 0) + (accessCounts.student_login || 0) + (accessCounts.login || 0)}
                  label="Logins"
                  accent="orange"
                  active={accessType === "logins"}
                  onClick={() => {
                    setAccessType("logins");
                    reveal("access-table");
                  }}
                />
                <StatCard
                  value={(accessCounts.admin_logout || 0) + (accessCounts.student_logout || 0)}
                  label="Logouts"
                  accent="blue"
                  active={accessType === "logouts"}
                  onClick={() => {
                    setAccessType("logouts");
                    reveal("access-table");
                  }}
                />
                <StatCard
                  value={accessCounts.security_alert || 0}
                  label="Security alerts"
                  accent="green"
                  active={accessType === "security_alert"}
                  onClick={() => {
                    setAccessType("security_alert");
                    reveal("access-table");
                  }}
                />
              </div>
              <div className="admin-filters">
                <input
                  type="search"
                  placeholder="Search email, IP, reason…"
                  value={accessQ}
                  onChange={(e) => setAccessQ(e.target.value)}
                />
                <select
                  value={accessType}
                  onChange={(e) => setAccessType(e.target.value)}
                  aria-label="Filter access event type"
                >
                  <option value="">All audit events</option>
                  <option value="logins">All logins</option>
                  <option value="logouts">All logouts</option>
                  <option value="admin_login">Admin login</option>
                  <option value="admin_logout">Admin logout</option>
                  <option value="student_login">Student login</option>
                  <option value="student_logout">Student logout</option>
                  <option value="login">Portal login</option>
                  <option value="security_alert">Security alert</option>
                </select>
              </div>
              <div className="admin-table-wrap" id="access-table">
                {accessLogs.length ? (
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>User</th>
                        <th>Event</th>
                        <th>Surface</th>
                        <th>IP</th>
                        <th>Status / reason</th>
                        <th>When</th>
                      </tr>
                    </thead>
                    <tbody>
                      {accessLogs.map((l) => {
                        const reasons = auditReasons(l);
                        return (
                          <tr key={l.id} onClick={() => setDetail(leadDetailHtml(l))}>
                            <td>
                              <strong>{l.name || "-"}</strong>
                              <small>{l.email || "-"}</small>
                            </td>
                            <td>
                              <StatusPill tone={leadTone(l.type)}>{l.type || "—"}</StatusPill>
                            </td>
                            <td>
                              <StatusPill tone="ink">{leadSurface(l)}</StatusPill>
                            </td>
                            <td>
                              <code className="admin-form-id">{leadClientIp(l) || "—"}</code>
                            </td>
                            <td>
                              <StatusPill
                                tone={
                                  l.type === "security_alert"
                                    ? "orange"
                                    : l.status === "signed_out"
                                      ? "ink"
                                      : "green"
                                }
                              >
                                {l.status || "—"}
                              </StatusPill>
                              {reasons ? <small className="admin-table-muted">{reasons}</small> : null}
                            </td>
                            <td className="admin-table-muted">
                              {new Date(l.createdAt).toLocaleString()}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                ) : (
                  <EmptyState
                    title="No access events yet"
                    hint="Admin/student sign-in, sign-out, and security alerts appear here. A preview also sits at the bottom of Leads."
                  />
                )}
              </div>
            </section>
          ) : null}

          {tab === "jobs" ? (
            <section className="app-panel is-active">
              <form
                className="app-form"
                onSubmit={async (e) => {
                  e.preventDefault();
                  const fd = new FormData(e.currentTarget);
                  const payload: Record<string, unknown> = Object.fromEntries(fd.entries());
                  payload.openings = Number(payload.openings || 1);
                  payload.highlights = String(payload.highlights || "")
                    .split("\n")
                    .map((s) => s.trim())
                    .filter(Boolean);
                  const res = await fetch(`${appsApiBase()}/api/admin/jobs`, {
                    method: "POST",
                    headers: authHeaders(token),
                    body: JSON.stringify(payload),
                  });
                  if (!res.ok) {
                    console.error("[Syncpedia] save job");
                    alert(SAFE);
                    return;
                  }
                  e.currentTarget.reset();
                  await loadAll(token);
                }}
              >
                <div className="app-form-head">
                  <h3>Post / update job</h3>
                  <p>Publish openings that sync to the careers page.</p>
                </div>
                <div className="apply-grid">
                  <label>
                    Title
                    <input name="title" required placeholder="Business Development Associate" />
                  </label>
                  <label>
                    Type
                    <input name="type" required placeholder="Full-time / Internship" />
                  </label>
                  <label>
                    Openings
                    <input name="openings" type="number" min={1} defaultValue={1} />
                  </label>
                  <label>
                    Pay
                    <input name="pay" placeholder="₹15,000 / month" />
                  </label>
                  <label>
                    Incentives
                    <input name="incentives" />
                  </label>
                  <label>
                    Duration
                    <input name="duration" />
                  </label>
                  <label>
                    Badge
                    <input name="badge" placeholder="Hiring now" />
                  </label>
                  <label>
                    Accent
                    <select name="accent" defaultValue="orange">
                      <option>orange</option>
                      <option>green</option>
                      <option>blue</option>
                      <option>lime</option>
                    </select>
                  </label>
                </div>
                <label>
                  About
                  <textarea name="about" rows={3} />
                </label>
                <label>
                  Highlights (one per line)
                  <textarea name="highlights" rows={3} />
                </label>
                <button className="button button-orange" type="submit">
                  Publish job
                </button>
              </form>
              <div className="app-cards">
                {jobs.length ? (
                  jobs.map((j) => (
                    <article key={j.id} className="app-entity">
                      <div>
                        <div className="app-entity-title-row">
                          <strong>{j.title}</strong>
                          <StatusPill tone={j.active === false ? "ink" : "green"}>
                            {j.active === false ? "Inactive" : "Active"}
                          </StatusPill>
                        </div>
                        <p>
                          {j.type} · {j.openings} openings · {j.pay}
                        </p>
                      </div>
                      <div className="app-entity-actions">
                        <button
                          type="button"
                          onClick={async () => {
                            await fetch(`${appsApiBase()}/api/admin/jobs/${encodeURIComponent(j.id)}`, {
                              method: "PUT",
                              headers: authHeaders(token),
                              body: JSON.stringify({ ...j, active: j.active === false }),
                            });
                            await loadAll(token);
                          }}
                        >
                          {j.active === false ? "Activate" : "Deactivate"}
                        </button>
                        <button
                          type="button"
                          className="is-danger"
                          onClick={async () => {
                            if (!confirm("Delete this job?")) return;
                            await fetch(`${appsApiBase()}/api/admin/jobs/${encodeURIComponent(j.id)}`, {
                              method: "DELETE",
                              headers: authHeaders(token),
                            });
                            await loadAll(token);
                          }}
                        >
                          Delete
                        </button>
                      </div>
                    </article>
                  ))
                ) : (
                  <EmptyState title="No jobs posted" hint="Use the form above to publish your first opening." />
                )}
              </div>

              <form
                className="app-form"
                onSubmit={async (e) => {
                  e.preventDefault();
                  const fd = new FormData(e.currentTarget);
                  const payload: Record<string, unknown> = Object.fromEntries(fd.entries());
                  payload.pay = Number(payload.pay || 0);
                  payload.coins = Number(payload.coins || 0);
                  const res = await fetch(`${appsApiBase()}/api/admin/gigs`, {
                    method: "POST",
                    headers: authHeaders(token),
                    body: JSON.stringify(payload),
                  });
                  if (!res.ok) {
                    console.error("[Syncpedia] save gig");
                    alert(SAFE);
                    return;
                  }
                  e.currentTarget.reset();
                  await loadAll(token);
                }}
              >
                <div className="app-form-head">
                  <h3>Post a gig</h3>
                  <p>These show on the community Earn tab.</p>
                </div>
                <div className="apply-grid">
                  <label>
                    Title
                    <input name="title" required placeholder="Fix landing page copy" />
                  </label>
                  <label>
                    Posted by
                    <input name="poster" placeholder="Syncpedia" />
                  </label>
                  <label>
                    Pay (₹)
                    <input name="pay" type="number" min={0} defaultValue={0} />
                  </label>
                  <label>
                    Coins
                    <input name="coins" type="number" min={0} defaultValue={0} />
                  </label>
                  <label>
                    Location
                    <input name="location" placeholder="Remote" />
                  </label>
                  <label>
                    Duration
                    <input name="duration" placeholder="3 days" />
                  </label>
                </div>
                <label>
                  Image URL
                  <input name="imageUrl" placeholder="https://" />
                </label>
                <label>
                  Brief
                  <textarea name="description" rows={3} />
                </label>
                <button className="button button-orange" type="submit">
                  Publish gig
                </button>
              </form>
              <div className="app-cards">
                {gigs.length ? (
                  gigs.map((g) => (
                    <article key={g.id} className="app-entity">
                      <div>
                        <div className="app-entity-title-row">
                          <strong>{g.title}</strong>
                          <StatusPill tone={g.active === false ? "ink" : "green"}>
                            {g.active === false ? "Inactive" : "Active"}
                          </StatusPill>
                        </div>
                        <p>
                          {g.poster || "Syncpedia"} · ₹{Number(g.pay || 0).toLocaleString("en-IN")} · +
                          {Number(g.coins || 0)} coins
                        </p>
                      </div>
                      <div className="app-entity-actions">
                        <button
                          type="button"
                          onClick={async () => {
                            await fetch(`${appsApiBase()}/api/admin/gigs/${encodeURIComponent(g.id)}`, {
                              method: "PUT",
                              headers: authHeaders(token),
                              body: JSON.stringify({ ...g, active: g.active === false }),
                            });
                            await loadAll(token);
                          }}
                        >
                          {g.active === false ? "Activate" : "Deactivate"}
                        </button>
                        <button
                          type="button"
                          className="is-danger"
                          onClick={async () => {
                            if (!confirm("Delete this gig?")) return;
                            await fetch(`${appsApiBase()}/api/admin/gigs/${encodeURIComponent(g.id)}`, {
                              method: "DELETE",
                              headers: authHeaders(token),
                            });
                            await loadAll(token);
                          }}
                        >
                          Delete
                        </button>
                      </div>
                    </article>
                  ))
                ) : (
                  <EmptyState title="No gigs posted" hint="Publish a gig above — it appears in the app Earn tab." />
                )}
              </div>
            </section>
          ) : null}

          {tab === "scrape" ? (
            <section className="app-panel is-active">
              <div className="admin-stats">
                <StatCard
                  value={jobSources.length}
                  label="Sources"
                  accent="ink"
                  active={!scrapeStatus}
                  onClick={() => {
                    setScrapeStatus("");
                    reveal("scrape-sources");
                  }}
                />
                <StatCard
                  value={scrapedListings.filter((l) => l.status === "pending").length}
                  label="Pending review"
                  accent="orange"
                  active={scrapeStatus === "pending"}
                  onClick={() => {
                    setScrapeStatus("pending");
                    reveal("scrape-listings");
                  }}
                />
                <StatCard
                  value={scrapedListings.filter((l) => l.status === "assigned").length}
                  label="Assigned to students"
                  accent="green"
                  active={scrapeStatus === "assigned"}
                  onClick={() => {
                    setScrapeStatus("assigned");
                    reveal("scrape-listings");
                  }}
                />
                <StatCard
                  value={scrapedListings.filter((l) => l.status === "rejected").length}
                  label="Rejected"
                  accent="blue"
                  active={scrapeStatus === "rejected"}
                  onClick={() => {
                    setScrapeStatus("rejected");
                    reveal("scrape-listings");
                  }}
                />
              </div>

              <div className="scrape-how-banner">
                <p className="script-label">How scraping works</p>
                <ol>
                  <li>Add or enable a source (URL + scrape instructions).</li>
                  <li>Run scrape — listings land as <strong>Pending</strong> (never auto-published).</li>
                  <li>Open the detail page, review tags &amp; apply URL.</li>
                  <li>
                    <strong>Assign</strong> to publish on the student Jobs portal and Future Roadmap map —
                    or Reject.
                  </li>
                </ol>
                <button
                  type="button"
                  className="button button-orange"
                  onClick={async () => {
                    const res = await fetch(`${appsApiBase()}/api/admin/scraped-jobs/run`, {
                      method: "POST",
                      headers: authHeaders(token),
                      body: JSON.stringify({}),
                    });
                    if (!res.ok) {
                      console.error("[Syncpedia] scrape run");
                      alert(SAFE);
                      return;
                    }
                    await loadAll(token);
                  }}
                >
                  Run scrape now
                </button>
              </div>

              <form
                className="app-form"
                onSubmit={async (e) => {
                  e.preventDefault();
                  const fd = new FormData(e.currentTarget);
                  const payload = Object.fromEntries(fd.entries());
                  const res = await fetch(`${appsApiBase()}/api/admin/job-sources`, {
                    method: "POST",
                    headers: authHeaders(token),
                    body: JSON.stringify({
                      ...payload,
                      active: payload.active === "on",
                    }),
                  });
                  if (!res.ok) {
                    console.error("[Syncpedia] save source");
                    alert(SAFE);
                    return;
                  }
                  e.currentTarget.reset();
                  await loadAll(token);
                }}
              >
                <div className="app-form-head">
                  <h3>Add job source</h3>
                  <p>Document the URL and exactly how this source should be scraped.</p>
                </div>
                <div className="apply-grid">
                  <label>
                    Name
                    <input name="name" required placeholder="Partner internship board" />
                  </label>
                  <label>
                    Source URL
                    <input name="url" required type="url" placeholder="https://" />
                  </label>
                  <label>
                    Kind
                    <select name="kind" defaultValue="partner-feed">
                      <option value="manual">Manual</option>
                      <option value="partner-feed">Partner feed</option>
                      <option value="rss">RSS</option>
                      <option value="careers-page">Careers page</option>
                    </select>
                  </label>
                  <label className="scrape-active-check">
                    Active
                    <input name="active" type="checkbox" defaultChecked />
                  </label>
                  <label className="full">
                    Notes
                    <input name="notes" placeholder="Ops notes for this source" />
                  </label>
                  <label className="full">
                    How we scrape (detail for admins)
                    <textarea
                      name="scrapeHow"
                      rows={3}
                      placeholder="Fetch → normalize → pending queue → admin assign"
                    />
                  </label>
                </div>
                <button type="submit" className="button button-dark">
                  Save source
                </button>
              </form>

              <h3 className="scrape-section-title" id="scrape-sources">Sources</h3>
              <div className="scrape-source-grid">
                {jobSources.map((s) => (
                  <article key={s.id} className={`scrape-source-card${s.active ? "" : " is-off"}`}>
                    <div className="scrape-source-top">
                      <strong>{s.name}</strong>
                      <StatusPill tone={s.active ? "green" : "ink"}>{s.active ? "Active" : "Off"}</StatusPill>
                    </div>
                    <p className="scrape-source-kind">{s.kind}</p>
                    <a href={s.url} target="_blank" rel="noreferrer">
                      {s.url}
                    </a>
                    <p>{s.notes || "No notes"}</p>
                    <details>
                      <summary>How we scrape</summary>
                      <p>{s.scrapeHow}</p>
                    </details>
                    <p className="scrape-source-meta">
                      Last checked:{" "}
                      {s.lastCheckedAt ? new Date(s.lastCheckedAt).toLocaleString() : "Never"}
                    </p>
                    <button
                      type="button"
                      className="is-danger"
                      onClick={async () => {
                        if (!confirm("Remove this source?")) return;
                        await fetch(`${appsApiBase()}/api/admin/job-sources/${encodeURIComponent(s.id)}`, {
                          method: "DELETE",
                          headers: authHeaders(token),
                        });
                        await loadAll(token);
                      }}
                    >
                      Remove
                    </button>
                  </article>
                ))}
              </div>

              <h3 className="scrape-section-title" id="scrape-listings">Scraped listings queue</h3>
              <div className="admin-table-wrap">
                {(scrapeStatus ? scrapedListings.filter((l) => l.status === scrapeStatus) : scrapedListings).length ? (
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Role</th>
                        <th>Source</th>
                        <th>Pay</th>
                        <th>Status</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(scrapeStatus ? scrapedListings.filter((l) => l.status === scrapeStatus) : scrapedListings).map((l) => (
                        <tr key={l.id}>
                          <td>
                            <strong>{l.title}</strong>
                            <small>
                              {l.company} · {l.location}
                            </small>
                          </td>
                          <td>{l.sourceName}</td>
                          <td>{l.pay}</td>
                          <td>
                            <StatusPill
                              tone={
                                l.status === "assigned"
                                  ? "green"
                                  : l.status === "rejected"
                                    ? "ink"
                                    : "orange"
                              }
                            >
                              {l.status}
                            </StatusPill>
                          </td>
                          <td>
                            <div className="admin-row-actions">
                              <button type="button" onClick={() => setScrapeDetailId(l.id)}>
                                Detail
                              </button>
                              {l.status !== "assigned" ? (
                                <button
                                  type="button"
                                  onClick={async () => {
                                    const res = await fetch(
                                      `${appsApiBase()}/api/admin/scraped-jobs/${encodeURIComponent(l.id)}/assign`,
                                      { method: "POST", headers: authHeaders(token), body: "{}" },
                                    );
                                    if (!res.ok) {
                                      console.error("[Syncpedia] assign scrape");
                                      alert(SAFE);
                                      return;
                                    }
                                    await loadAll(token);
                                  }}
                                >
                                  Assign
                                </button>
                              ) : null}
                              {l.status !== "rejected" && l.status !== "assigned" ? (
                                <button
                                  type="button"
                                  className="is-danger"
                                  onClick={async () => {
                                    await fetch(
                                      `${appsApiBase()}/api/admin/scraped-jobs/${encodeURIComponent(l.id)}/status`,
                                      {
                                        method: "POST",
                                        headers: authHeaders(token),
                                        body: JSON.stringify({ status: "rejected" }),
                                      },
                                    );
                                    await loadAll(token);
                                  }}
                                >
                                  Reject
                                </button>
                              ) : null}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <EmptyState
                    title="No scraped listings yet"
                    hint="Add sources and run scrape — pending roles appear here for assign / reject."
                  />
                )}
              </div>

              {scrapeDetailId
                ? (() => {
                    const l = scrapedListings.find((x) => x.id === scrapeDetailId);
                    if (!l) return null;
                    return (
                      <>
                        <button
                          type="button"
                          className="admin-detail-scrim"
                          aria-label="Close"
                          onClick={() => setScrapeDetailId(null)}
                        />
                        <div className="admin-detail" role="dialog" aria-modal="true">
                          <button
                            type="button"
                            className="admin-detail-close"
                            aria-label="Close"
                            onClick={() => setScrapeDetailId(null)}
                          >
                            ×
                          </button>
                          <p className="script-label">{l.sourceName}</p>
                          <h2>{l.title}</h2>
                          <dl className="admin-dl">
                            <div>
                              <dt>Company</dt>
                              <dd>{l.company}</dd>
                            </div>
                            <div>
                              <dt>Location</dt>
                              <dd>{l.location}</dd>
                            </div>
                            <div>
                              <dt>Type</dt>
                              <dd>{l.type}</dd>
                            </div>
                            <div>
                              <dt>Pay</dt>
                              <dd>{l.pay}</dd>
                            </div>
                            <div>
                              <dt>Status</dt>
                              <dd>{l.status}</dd>
                            </div>
                            <div>
                              <dt>Apply URL</dt>
                              <dd>
                                <a href={l.url} target="_blank" rel="noreferrer">
                                  {l.url}
                                </a>
                              </dd>
                            </div>
                            <div>
                              <dt>Tags</dt>
                              <dd>{(l.tags || []).join(", ") || "-"}</dd>
                            </div>
                            <div>
                              <dt>Summary</dt>
                              <dd>{l.summary}</dd>
                            </div>
                            {l.assignedJobId ? (
                              <div>
                                <dt>Student job id</dt>
                                <dd>{l.assignedJobId}</dd>
                              </div>
                            ) : null}
                          </dl>
                        </div>
                      </>
                    );
                  })()
                : null}
            </section>
          ) : null}

          {tab === "reels" ? (
            <section className="app-panel is-active">
              <form
                id="admin-reel-form"
                className="app-form admin-reel-form"
                onSubmit={(e) => {
                  e.preventDefault();
                  void saveReel(false);
                }}
              >
                {reelNotice ? (
                  <p className="admin-reel-notice" role="status">
                    {reelNotice}
                  </p>
                ) : null}
                <div className="app-form-head">
                  <h3>{reelDraft.id ? "Edit Instagram reel" : "Add Instagram reel"}</h3>
                  <p>
                    {reelDraft.id
                      ? "Change the fields below, then save. This updates the card on the website."
                      : "Cards show on the site in 9:16. Thumbnail can be left blank — we fill it from the Instagram URL or the latest reel still."}
                  </p>
                </div>
                <div className="apply-grid">
                  <label>
                    Name
                    <input
                      name="name"
                      required
                      minLength={2}
                      value={reelDraft.name}
                      onChange={(e) => setReelDraft((d) => ({ ...d, name: e.target.value }))}
                    />
                  </label>
                  <label>
                    Handle
                    <input
                      name="handle"
                      placeholder="@syncpedia.technologies"
                      value={reelDraft.handle}
                      onChange={(e) => setReelDraft((d) => ({ ...d, handle: e.target.value }))}
                    />
                  </label>
                  <label className="full">
                    Instagram reel URL
                    <input
                      name="url"
                      type="url"
                      placeholder="https://www.instagram.com/reel/..."
                      value={reelDraft.url}
                      onChange={(e) => {
                        const url = canonicalizeInstagramUrl(e.target.value);
                        setReelDraft((d) => ({
                          ...d,
                          url,
                          thumbnail: d.thumbnail.trim() ? d.thumbnail : autofillReelThumbnail(url, reels, d.id),
                        }));
                      }}
                    />
                  </label>
                  <label className="full">
                    Thumbnail path / URL
                    <input
                      name="thumbnail"
                      placeholder="Leave blank to auto-fill from Instagram or the latest reel"
                      value={reelDraft.thumbnail}
                      onChange={(e) => setReelDraft((d) => ({ ...d, thumbnail: e.target.value }))}
                    />
                    {reelDraft.thumbnail ? (
                      <small className="admin-table-muted">Preview uses this still. Clear the field to auto-fill on save.</small>
                    ) : (
                      <small className="admin-table-muted">
                        Blank is fine — we’ll use the Instagram still, or the latest existing thumbnail.
                      </small>
                    )}
                  </label>
                </div>
                <div className="app-form-actions">
                  <button className="button button-orange" type="submit" disabled={reelSaving}>
                    {reelSaving ? "Saving…" : reelDraft.id ? "Save changes" : "Save reel"}
                  </button>
                  <button
                    className="button button-dark"
                    type="button"
                    onClick={() => setReelDraft({ id: "", name: "", handle: "", url: "", thumbnail: "" })}
                  >
                    Clear form
                  </button>
                </div>
              </form>
              {reelDup ? (
                <div className="admin-reel-dup" role="dialog" aria-modal="true" aria-labelledby="reel-dup-title">
                  <button
                    type="button"
                    className="admin-reel-dup-scrim"
                    aria-label="Close"
                    onClick={() => setReelDup(null)}
                  />
                  <div className="admin-reel-dup-card">
                    <p className="script-label">Already on the wall</p>
                    <h3 id="reel-dup-title">This Instagram reel already exists</h3>
                    <p>
                      <strong>{reelDup.name}</strong>
                      {reelDup.handle ? ` · ${reelDup.handle}` : ""}
                    </p>
                    <p className="admin-table-muted">{reelDup.url}</p>
                    <p>Do you want to edit the existing card, or create a duplicate?</p>
                    <div className="app-form-actions">
                      <button
                        type="button"
                        className="button button-orange"
                        onClick={() => {
                          const r = reelDup;
                          setReelDraft({
                            id: r.id,
                            name: r.name || "",
                            handle: r.handle || "",
                            url: r.url || "",
                            thumbnail: r.thumbnail || "",
                          });
                          setReelDup(null);
                          setReelNotice("Editing the existing reel. Save changes when you are done.");
                          reveal("admin-reel-form");
                        }}
                      >
                        Edit existing
                      </button>
                      <button
                        type="button"
                        className="button button-dark"
                        disabled={reelSaving}
                        onClick={() => {
                          setReelDup(null);
                          void saveReel(true);
                        }}
                      >
                        Create duplicate
                      </button>
                    </div>
                  </div>
                </div>
              ) : null}
              <div className="app-cards">
                {reels.length ? (
                  reels.map((r) => (
                    <article key={r.id} className={`app-entity${reelDraft.id === r.id ? " is-editing" : ""}`}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={adminReelCover(r.url, r.thumbnail)}
                        alt=""
                        className="app-thumb"
                        onError={(e) => {
                          const el = e.currentTarget;
                          const ig = igMediaThumb(r.url);
                          if (ig && !el.src.includes("instagram.com")) {
                            el.src = ig;
                            return;
                          }
                          el.removeAttribute("src");
                        }}
                      />
                      <div>
                        <strong>{r.name}</strong>
                        <p>{r.handle || ""}</p>
                        <small>{r.url || "No Instagram URL yet"}</small>
                      </div>
                      <div className="app-entity-actions">
                        <button
                          type="button"
                          onClick={() => {
                            setReelDraft({
                              id: r.id,
                              name: r.name || "",
                              handle: r.handle || "",
                              url: r.url || "",
                              thumbnail: r.thumbnail || "",
                            });
                            reveal("admin-reel-form");
                          }}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="is-danger"
                          onClick={async () => {
                            if (!confirm("Delete this reel card?")) return;
                            await fetch(`${appsApiBase()}/api/admin/reels/${r.id}`, {
                              method: "DELETE",
                              headers: authHeaders(token),
                            });
                            if (reelDraft.id === r.id) {
                              setReelDraft({ id: "", name: "", handle: "", url: "", thumbnail: "" });
                            }
                            await loadAll(token);
                          }}
                        >
                          Delete
                        </button>
                      </div>
                    </article>
                  ))
                ) : (
                  <EmptyState title="No reels yet" hint="Add a thumbnail and Instagram URL to feature a reel." />
                )}
              </div>
            </section>
          ) : null}

          {tab === "marketing" ? (
            <section className="app-panel is-active">
              <div className="admin-stats" id="mkt-stats">
                <StatCard
                  value={mkt.summary?.leads || 0}
                  label="Leads"
                  accent="orange"
                  onClick={() => {
                    setLeadsFocus("crm");
                    setLeadType("");
                    setTab("leads");
                    history.replaceState(null, "", "#leads");
                  }}
                />
                <StatCard
                  value={mkt.summary?.applications || 0}
                  label="Applications"
                  accent="green"
                  onClick={() => {
                    setLeadsFocus("apps");
                    setTab("leads");
                    history.replaceState(null, "", "#applications");
                    window.setTimeout(() => reveal("leads-applications"), 80);
                  }}
                />
                <StatCard
                  value={mkt.summary?.jobs || 0}
                  label="Active jobs"
                  accent="ink"
                  onClick={() => {
                    setTab("jobs");
                    history.replaceState(null, "", "#jobs");
                  }}
                />
                <StatCard
                  value={mkt.summary?.reels || 0}
                  label="Reels"
                  accent="blue"
                  onClick={() => {
                    setTab("reels");
                    history.replaceState(null, "", "#reels");
                  }}
                />
              </div>
              <div className="mkt-grid">
                <div className="mkt-card">
                  <h3>Top pages</h3>
                  <ul>
                    {(mkt.topPages || []).length ? (
                      (mkt.topPages || []).map((p) => (
                        <li key={p.page}>
                          <strong>{p.page}</strong>
                          <span>{p.views} views</span>
                        </li>
                      ))
                    ) : (
                      <li className="mkt-empty">No pageview data yet</li>
                    )}
                  </ul>
                </div>
                <div className="mkt-card">
                  <h3>Needs attention</h3>
                  <ul>
                    {(mkt.lowPages || []).length ? (
                      (mkt.lowPages || []).map((p) => (
                        <li key={p.page}>
                          <strong>{p.page}</strong>
                          <span>only {p.views} views</span>
                        </li>
                      ))
                    ) : (
                      <li className="mkt-empty">Nothing flagged yet</li>
                    )}
                  </ul>
                </div>
                <div className="mkt-card mkt-wide">
                  <h3>Tips</h3>
                  <ul>
                    {(mkt.tips || []).length ? (
                      (mkt.tips || []).map((t) => <li key={t}>{t}</li>)
                    ) : (
                      <li className="mkt-empty">Tips will appear as data grows.</li>
                    )}
                  </ul>
                </div>
              </div>
            </section>
          ) : null}

          {tab === "community" ? (
            <section className="app-panel is-active">
              <div className="mkt-card" style={{ maxWidth: 720 }}>
                <h3>Community app console</h3>
                <p className="admin-table-muted">
                  Add, edit, and post certifications, internships, events, gigs, quizzes, members, and
                  Hot news from the community app. Leads created there appear in this CRM with surface{" "}
                  <strong>app</strong> and a clickable source URL.
                </p>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginTop: 16 }}>
                  <a className="button button-orange" href={`${SITE.appUrl}/admin`} target="_blank" rel="noreferrer">
                    Open app admin
                  </a>
                  <a className="button button-dark" href="/admin/community">
                    Embed console
                  </a>
                  <a className="button" href={`${SITE.appUrl}`} target="_blank" rel="noreferrer">
                    View app
                  </a>
                </div>
              </div>
            </section>
          ) : null}

          {tab === "agents" ? (
            <section className="app-panel is-active">
              <div className="admin-stats">
                <StatCard
                  value={agentMeta.prompts?.masterChars || 0}
                  label="Master prompt chars"
                  accent="orange"
                />
                <StatCard
                  value={agentMeta.prompts?.coachChars || 0}
                  label="Coach prompt chars"
                  accent="green"
                />
                <StatCard
                  value={agentMeta.prompts?.knowledgeChars || 0}
                  label="Knowledge chars"
                  accent="ink"
                />
                <StatCard
                  value={agentMeta.troy?.configured ? "on" : "off"}
                  label="Troy proxy"
                  accent="blue"
                />
              </div>

              <p className="admin-table-muted" style={{ marginBottom: "1rem" }}>
                {troyHealth || "Checking Troy…"} Syncpedia Master → Career Coach.
              </p>

              <div className="mkt-grid" style={{ marginBottom: "1.25rem" }}>
                <div className="mkt-card">
                  <h3>Agents</h3>
                  <ul>
                    {(agentMeta.agents || []).map((a) => (
                      <li key={a.id}>
                        <strong>{a.name}</strong>
                        <span>{a.role}</span>
                      </li>
                    ))}
                    {!(agentMeta.agents || []).length ? (
                      <li className="mkt-empty">Load Agents tab to refresh</li>
                    ) : null}
                  </ul>
                </div>
                <div className="mkt-card">
                  <h3>Pack files</h3>
                  <ul>
                    {(agentMeta.pack || []).map((f) => (
                      <li key={f.file}>
                        <button
                          type="button"
                          style={{
                            background: "none",
                            border: "none",
                            padding: 0,
                            color: "inherit",
                            cursor: "pointer",
                            textAlign: "left",
                            font: "inherit",
                          }}
                          onClick={() => setAgentFile(f.file)}
                        >
                          <strong>{f.file}</strong>
                        </button>
                        <span>
                          {f.exists ? f.source : "missing"}
                          {f.editable ? "" : " · read-only"}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="admin-form-card" style={{ marginBottom: "1.25rem" }}>
                <label>
                  Training file
                  <select
                    value={agentFile}
                    onChange={(e) => setAgentFile(e.target.value)}
                  >
                    {(agentMeta.pack || [
                      { file: "01-SYNCEDIA-MASTER.md" },
                      { file: "02-CAREER-COACH.md" },
                      { file: "03-SITE-KNOWLEDGE.md" },
                    ]).map((f) => (
                      <option key={f.file} value={f.file}>
                        {f.file}
                      </option>
                    ))}
                  </select>
                </label>
                <p className="admin-table-muted">
                  Source: {agentSource || "—"} {agentStatus ? `· ${agentStatus}` : ""}
                </p>
                <textarea
                  value={agentContent}
                  onChange={(e) => setAgentContent(e.target.value)}
                  rows={16}
                  style={{ width: "100%", fontFamily: "ui-monospace, monospace", fontSize: 12 }}
                />
                <div style={{ display: "flex", gap: "0.75rem", marginTop: "0.75rem" }}>
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={async () => {
                      if (!token) return;
                      setAgentStatus("Saving…");
                      const res = await fetch(
                        `${appsApiBase()}/api/admin/agents/pack/${encodeURIComponent(agentFile)}`,
                        {
                          method: "PUT",
                          headers: {
                            ...authHeaders(token),
                            "Content-Type": "application/json",
                          },
                          body: JSON.stringify({ content: agentContent }),
                        },
                      );
                      const data = (await res.json()) as { ok?: boolean; error?: string };
                      setAgentStatus(data.ok ? "Saved override" : data.error || "Save failed");
                      await loadAgentsMeta(token);
                      await loadAgentPackFile(token, agentFile);
                    }}
                  >
                    Save override
                  </button>
                  <button
                    type="button"
                    className="btn"
                    onClick={() => token && void loadAgentPackFile(token, agentFile)}
                  >
                    Reload
                  </button>
                </div>
              </div>

              <div className="admin-form-card">
                <h3>Test chat (Troy)</h3>
                <textarea
                  value={agentChat}
                  onChange={(e) => setAgentChat(e.target.value)}
                  rows={3}
                  placeholder="How do I sign in? / I want AI job"
                  style={{ width: "100%" }}
                />
                <button
                  type="button"
                  className="btn btn-primary"
                  style={{ marginTop: "0.75rem" }}
                  onClick={async () => {
                    if (!token || !agentChat.trim()) return;
                    setAgentReply("…");
                    const res = await fetch(`${appsApiBase()}/api/admin/agents/chat`, {
                      method: "POST",
                      headers: {
                        ...authHeaders(token),
                        "Content-Type": "application/json",
                      },
                      body: JSON.stringify({ message: agentChat, agent: "auto" }),
                    });
                    const data = (await res.json()) as {
                      answer?: string;
                      source?: string;
                      handed_off?: boolean;
                      error?: string;
                    };
                    setAgentReply(
                      [
                        data.answer || data.error || "No reply",
                        data.source ? `source=${data.source}` : "",
                        data.handed_off ? "handed_off=true" : "",
                      ]
                        .filter(Boolean)
                        .join("\n"),
                    );
                  }}
                >
                  Send via Troy
                </button>
                {agentReply ? (
                  <pre
                    style={{
                      marginTop: "0.75rem",
                      whiteSpace: "pre-wrap",
                      fontSize: 13,
                    }}
                  >
                    {agentReply}
                  </pre>
                ) : null}
              </div>
            </section>
          ) : null}
        </main>
      </div>

      {detail ? (
        <>
          <button
            type="button"
            className="admin-detail-scrim"
            aria-label="Close detail"
            onClick={() => setDetail(null)}
          />
          <div className="admin-detail" id="admin-detail" role="dialog" aria-modal="true">
            <button
              type="button"
              className="admin-detail-close"
              id="detail-close"
              aria-label="Close"
              onClick={() => setDetail(null)}
            >
              ×
            </button>
            <div id="detail-body" dangerouslySetInnerHTML={{ __html: detail }} />
          </div>
        </>
      ) : null}
    </div>
  );
}
