"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
  type ReactNode,
  type SVGProps,
} from "react";
import { BuyCourseButton } from "@/components/checkout/BuyCourseButton";
import { OpenCurriculumButton } from "@/components/courses/CurriculumPdfViewer";
import {
  StudentProfileCard,
  StudentProfileGate,
  type StudentProfile,
} from "@/components/students/StudentProfileGate";
import { RoadmapBuilder } from "@/components/students/RoadmapBuilder";
import { StudentNotificationBell } from "@/components/students/StudentNotificationBell";
import { COURSES, listCatalogCourses } from "@/data/courses";
import { hasCurriculumPdf } from "@/data/curricula";
import { JOBS, type Job } from "@/data/jobs";
import { appsApiBase } from "@/lib/api";
import { SITE, appInternshipsUrl, appUrl } from "@/lib/site";
import { clearStudentSession, readStudentSession, writeStudentSession, type StudentSession } from "@/lib/session";

type Panel =
  | "home-panel"
  | "profile-panel"
  | "roadmap-panel"
  | "my-courses-panel"
  | "courses-panel"
  | "jobs-panel"
  | "apps-panel"
  | "certs-panel"
  | "settings-panel";

const TITLES: Record<Panel, [string, string]> = {
  "home-panel": ["Overview", "Pick up where you left off"],
  "profile-panel": ["Your profile", "Name, phone, college, degree, and resume on file"],
  "roadmap-panel": ["Future roadmap", "Career coach · tracks · ladders · courses"],
  "my-courses-panel": ["My courses", "Purchases · curriculum · access"],
  "courses-panel": ["All courses", "Browse the Syncpedia catalog"],
  "jobs-panel": ["Apply for jobs", "BDA · Internships · HR · Madhapur"],
  "apps-panel": ["My applications", "Selected · shortlisted · under review"],
  "certs-panel": ["Certificates", "Roadmap milestones you’ve earned"],
  "settings-panel": ["Settings", "Profile details and resume"],
};

const PANEL_IDS: Panel[] = [
  "home-panel",
  "profile-panel",
  "roadmap-panel",
  "my-courses-panel",
  "courses-panel",
  "jobs-panel",
  "apps-panel",
  "certs-panel",
  "settings-panel",
];

function DashIcon({ children, ...props }: SVGProps<SVGSVGElement> & { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="18"
      height="18"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      {children}
    </svg>
  );
}

const NAV_ICONS: Record<Panel, ReactNode> = {
  "home-panel": (
    <DashIcon>
      <path d="M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-5v-6H10v6H5a1 1 0 0 1-1-1z" />
    </DashIcon>
  ),
  "my-courses-panel": (
    <DashIcon>
      <path d="M4 5h10v14H4z" />
      <path d="M14 8h6v11h-6z" />
      <path d="M7 9h4" />
      <path d="M7 13h4" />
    </DashIcon>
  ),
  "courses-panel": (
    <DashIcon>
      <path d="M3 7h18v12H3z" />
      <path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
      <path d="M8 12h8" />
    </DashIcon>
  ),
  "roadmap-panel": (
    <DashIcon>
      <circle cx="6" cy="7" r="2" />
      <circle cx="12" cy="12" r="2" />
      <circle cx="18" cy="17" r="2" />
      <path d="M8 8.2 10.2 10.5" />
      <path d="M13.8 13.5 16 15.8" />
    </DashIcon>
  ),
  "certs-panel": (
    <DashIcon>
      <circle cx="12" cy="9" r="5" />
      <path d="M9.5 13.5 8 20l4-2 4 2-1.5-6.5" />
    </DashIcon>
  ),
  "jobs-panel": (
    <DashIcon>
      <rect x="3" y="7" width="18" height="13" rx="2" />
      <path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
      <path d="M3 12h18" />
    </DashIcon>
  ),
  "apps-panel": (
    <DashIcon>
      <path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2" />
      <rect x="9" y="3" width="6" height="4" rx="1" />
      <path d="M9 12h6" />
      <path d="M9 16h4" />
    </DashIcon>
  ),
  "profile-panel": (
    <DashIcon>
      <circle cx="12" cy="8" r="3.5" />
      <path d="M5 20a7 7 0 0 1 14 0" />
    </DashIcon>
  ),
  "settings-panel": (
    <DashIcon>
      <circle cx="12" cy="12" r="3" />
      <path d="M12 3v2M12 19v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M3 12h2M19 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
    </DashIcon>
  ),
};

const NAV_ITEMS: { id: Panel; label: string }[] = [
  { id: "home-panel", label: "Overview" },
  { id: "my-courses-panel", label: "My courses" },
  { id: "courses-panel", label: "All courses" },
  { id: "roadmap-panel", label: "Roadmap" },
  { id: "certs-panel", label: "Certificates" },
  { id: "jobs-panel", label: "Jobs" },
  { id: "apps-panel", label: "Applications" },
  { id: "profile-panel", label: "Profile" },
  { id: "settings-panel", label: "Settings" },
];

type AppRow = {
  id: string;
  jobTitle: string;
  status: string;
  createdAt: string;
  updatedAt?: string | null;
  resumeName?: string;
};

type AppStatusMeta = {
  tone: "new" | "review" | "shortlist" | "selected" | "rejected";
  label: string;
  headline: string;
  detail: string;
  step: number; // 0..3 on the positive path; rejected uses -1
};

function appStatusMeta(raw?: string): AppStatusMeta {
  const key = String(raw || "New").trim().toLowerCase();
  if (key === "hired" || key === "selected") {
    return {
      tone: "selected",
      label: "Selected",
      headline: "You’ve been selected",
      detail: "Syncpedia hiring selected you for this role. We’ll reach out on your email or phone for next steps.",
      step: 3,
    };
  }
  if (key === "rejected" || key === "not selected") {
    return {
      tone: "rejected",
      label: "Not selected",
      headline: "Not selected for this role",
      detail: "You weren’t selected this time. You can still apply to other Syncpedia openings.",
      step: -1,
    };
  }
  if (key === "shortlisted") {
    return {
      tone: "shortlist",
      label: "Shortlisted",
      headline: "You’re shortlisted",
      detail: "Your application made the shortlist. Hiring may contact you soon for the next round.",
      step: 2,
    };
  }
  if (key === "reviewing" || key === "under review") {
    return {
      tone: "review",
      label: "Under review",
      headline: "Application under review",
      detail: "The hiring team is reviewing your application. Check back here for updates.",
      step: 1,
    };
  }
  return {
    tone: "new",
    label: "Received",
    headline: "Application received",
    detail: "We received your application. Status updates will show here when hiring moves it forward.",
    step: 0,
  };
}

const APP_PIPELINE = ["Received", "Under review", "Shortlisted", "Selected"] as const;

type OwnedCourse = {
  slug: string;
  title?: string;
  amount?: number;
  createdAt?: string;
};

type CertRow = {
  id: string;
  title: string;
  trackId?: string;
  levelId?: string;
  issuedAt?: string;
};

const SAFE = "Something went wrong. Please try again shortly.";
const YEARS = Array.from({ length: 16 }, (_, i) => String(2035 - i));
const DEGREES = [
  "B.Tech / B.E.",
  "B.Sc",
  "BCA",
  "BBA",
  "M.Tech / M.E.",
  "M.Sc",
  "MCA",
  "MBA",
  "Diploma",
  "Other",
];

function studentHeaders(session: StudentSession) {
  return {
    "Content-Type": "application/json",
    Authorization: `Bearer ${session.token}`,
    "X-Student-Email": session.email,
  };
}

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("read failed"));
    reader.readAsDataURL(file);
  });
}

export function StudentDashboardClient() {
  const router = useRouter();
  const [session, setSession] = useState<StudentSession | null>(null);
  const [panel, setPanel] = useState<Panel>("home-panel");
  const [sideOpen, setSideOpen] = useState(false);
  const [q, setQ] = useState("");
  const [roadmapQuery, setRoadmapQuery] = useState("");
  const [jobs, setJobs] = useState<Job[]>(JOBS);
  const [apps, setApps] = useState<AppRow[]>([]);
  const [owned, setOwned] = useState<OwnedCourse[]>([]);
  const [certs, setCerts] = useState<CertRow[]>([]);
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [profileReady, setProfileReady] = useState(false);
  const [settingsStatus, setSettingsStatus] = useState("");
  const [settingsSaving, setSettingsSaving] = useState(false);
  const [editName, setEditName] = useState("");
  const [editPhone, setEditPhone] = useState("");
  const [editCollege, setEditCollege] = useState("");
  const [editYear, setEditYear] = useState("");
  const [editDegree, setEditDegree] = useState("");
  const [editResume, setEditResume] = useState<File | null>(null);

  const onProfileComplete = useCallback((p: StudentProfile) => {
    setProfile(p);
    setProfileReady(true);
    setEditName(p.name || "");
    setEditPhone(p.phone || "");
    setEditCollege(p.college || "");
    setEditYear(p.passoutYear || "");
    setEditDegree(p.degree || "");
    setSession((prev) => (prev ? { ...prev, name: p.name, phone: p.phone, studentId: p.studentId || prev.studentId } : prev));
  }, []);

  const goPanel = useCallback((id: Panel) => {
    setPanel(id);
    setSideOpen(false);
    const url = new URL(window.location.href);
    url.searchParams.set("panel", id);
    if (id !== "roadmap-panel") url.searchParams.delete("q");
    history.replaceState(null, "", `${url.pathname}?${url.searchParams.toString()}`);
  }, []);

  useEffect(() => {
    const s = readStudentSession();
    if (!s) {
      const next = `${location.pathname}${location.search}${location.hash}`;
      router.replace(`/students/login?next=${encodeURIComponent(next.startsWith("/") ? next : "/students/dashboard")}`);
      return;
    }
    setSession(s);
    const params = new URLSearchParams(location.search);
    const fromQuery = params.get("panel") as Panel | null;
    const hash = location.hash.replace("#", "") as Panel;
    const legacyLms = fromQuery === ("lms-panel" as Panel) || hash === ("lms-panel" as Panel);
    const resolved =
      (legacyLms && "courses-panel") ||
      (fromQuery && PANEL_IDS.includes(fromQuery) && fromQuery) ||
      (PANEL_IDS.includes(hash) && hash) ||
      "home-panel";
    setPanel(resolved as Panel);
    const rq = params.get("q");
    if (rq) {
      setRoadmapQuery(rq);
      if (!fromQuery && !hash) setPanel("roadmap-panel");
    }
  }, [router]);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch(`${appsApiBase()}/api/jobs`);
        const data = (await res.json().catch(() => ({}))) as { jobs?: Job[] };
        if (res.ok && Array.isArray(data.jobs) && data.jobs.length) setJobs(data.jobs as Job[]);
      } catch {
        /* keep static JOBS */
      }
    })();
  }, []);

  useEffect(() => {
    if (!session?.email || !profileReady) return;
    const headers = studentHeaders(session);
    (async () => {
      try {
        const [appsRes, coursesRes, certsRes] = await Promise.all([
          fetch(`${appsApiBase()}/api/students/applications`, { headers }),
          fetch(`${appsApiBase()}/api/payments/my-courses`, { headers }),
          fetch(`${appsApiBase()}/api/roadmap/certificates`, { headers }),
        ]);
        if (appsRes.ok) {
          const data = (await appsRes.json()) as { applications?: AppRow[] };
          setApps(data.applications || []);
        } else {
          try {
            const local = JSON.parse(localStorage.getItem("syncpedia_my_applications") || "[]") as AppRow[];
            setApps(local.filter((a) => true));
          } catch {
            setApps([]);
          }
        }
        if (coursesRes.ok) {
          const data = (await coursesRes.json()) as { courses?: OwnedCourse[]; purchases?: OwnedCourse[] };
          setOwned(data.courses || data.purchases || []);
        }
        if (certsRes.ok) {
          const data = (await certsRes.json()) as { certificates?: CertRow[] };
          setCerts(data.certificates || []);
        }
      } catch {
        console.error("[Syncpedia] student workspace load");
      }
    })();
  }, [session, profileReady, panel]);

  const filtered = useMemo(() => {
    const catalog = listCatalogCourses();
    const needle = q.toLowerCase().trim();
    if (!needle) return catalog;
    return catalog.filter((c) => `${c.title} ${c.blurb}`.toLowerCase().includes(needle));
  }, [q]);

  const ownedSlugs = useMemo(() => new Set(owned.map((c) => c.slug)), [owned]);
  const featuredCourse = useMemo(
    () => filtered.find((c) => !ownedSlugs.has(c.slug)) || filtered[0] || null,
    [filtered, ownedSlugs],
  );

  async function saveSettings(e: FormEvent) {
    e.preventDefault();
    if (!session) return;
    setSettingsSaving(true);
    setSettingsStatus("Saving…");
    try {
      if (editCollege.trim().length < 2) {
        setSettingsStatus("Please enter your college name.");
        setSettingsSaving(false);
        return;
      }
      const payload: Record<string, unknown> = {
        name: editName.trim(),
        phone: editPhone.trim(),
        college: editCollege.trim(),
        passoutYear: editYear,
        degree: editDegree,
        picture: session.picture || "",
      };
      if (editResume) {
        if (editResume.size > 5 * 1024 * 1024) {
          setSettingsStatus("Resume must be 5 MB or smaller.");
          setSettingsSaving(false);
          return;
        }
        payload.resumeBase64 = await fileToBase64(editResume);
        payload.resumeName = editResume.name;
        payload.resumeMime = editResume.type || "application/pdf";
      } else if (profile?.resumeName) {
        payload.resumeName = profile.resumeName;
      }
      const res = await fetch(`${appsApiBase()}/api/students/profile`, {
        method: "POST",
        headers: studentHeaders(session),
        body: JSON.stringify(payload),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        profile?: StudentProfile;
        error?: string;
      };
      if (!res.ok || !data.profile) {
        setSettingsStatus(SAFE);
        return;
      }
      onProfileComplete(data.profile);
      writeStudentSession({
        ...session,
        name: data.profile.name,
        phone: data.profile.phone,
        studentId: data.profile.studentId || session.studentId,
      });
      setEditResume(null);
      setSettingsStatus("Profile updated.");
    } catch {
      console.error("[Syncpedia] settings save");
      setSettingsStatus(SAFE);
    } finally {
      setSettingsSaving(false);
    }
  }

  if (!session) {
    return (
      <div className="dash-page students-dash">
        <p style={{ padding: 40 }}>Checking sign-in…</p>
      </div>
    );
  }

  if (!profileReady) {
    return (
      <div className="dash-page students-dash">
        <StudentProfileGate session={session} onComplete={onProfileComplete} />
      </div>
    );
  }

  const [title, sub] = TITLES[panel];
  const openApps = apps.filter((a) => {
    const s = String(a.status || "").toLowerCase();
    return !["rejected", "hired", "selected"].includes(s);
  }).length;

  return (
    <div className="dash-page students-dash students-dash--pro">
      <div className="dash-shell">
        <aside className={`dash-sidebar${sideOpen ? " is-open" : ""}`}>
          <div className="dash-side-head">
            <Link className="dash-brand" href={SITE.url}>
              <Image src="/assets/brand/lockup-orange-dark.png" alt="Syncpedia" width={132} height={36} priority />
            </Link>
            <div className="dash-side-intro">
              <strong>{session.name || "Learner"}</strong>
              {session.studentId ? <span className="dash-student-id">{session.studentId}</span> : null}
            </div>
            <button type="button" className="dash-upgrade" onClick={() => goPanel("courses-panel")}>
              Browse courses
            </button>
          </div>

          <nav className="dash-nav" aria-label="Dashboard">
            {NAV_ITEMS.map(({ id, label }) => (
              <button
                key={id}
                type="button"
                className={`dash-nav-item${panel === id ? " is-active" : ""}`}
                onClick={() => goPanel(id)}
              >
                <span className="dash-ico">{NAV_ICONS[id]}</span>
                <span className="dash-nav-text">{label}</span>
              </button>
            ))}
            <div className="dash-nav-divider" role="presentation" />
            <a className="dash-nav-item" href={appUrl("/")} target="_blank" rel="noreferrer">
              <span className="dash-ico">
                <DashIcon>
                  <circle cx="12" cy="12" r="8" />
                  <path d="M3 12h18" />
                  <path d="M12 4a14 14 0 0 1 0 16" />
                  <path d="M12 4a14 14 0 0 0 0 16" />
                </DashIcon>
              </span>
              <span className="dash-nav-text">Community</span>
            </a>
            <a className="dash-nav-item" href={appInternshipsUrl()} target="_blank" rel="noreferrer">
              <span className="dash-ico">
                <DashIcon>
                  <path d="M12 3v18" />
                  <path d="M5 8h14" />
                  <path d="M7 12h10" />
                  <path d="M9 16h6" />
                </DashIcon>
              </span>
              <span className="dash-nav-text">Internships</span>
            </a>
            <Link className="dash-nav-item" href="/contact">
              <span className="dash-ico">
                <DashIcon>
                  <path d="M4 6h16v12H4z" />
                  <path d="m4 7 8 6 8-6" />
                </DashIcon>
              </span>
              <span className="dash-nav-text">Support</span>
            </Link>
          </nav>

          <div className="dash-side-foot">
            <div className="dash-user">
              <span>{session.email}</span>
            </div>
            <button
              type="button"
              className="dash-logout"
              onClick={() => {
                void (async () => {
                  try {
                    await fetch(`${appsApiBase()}/api/students/logout`, {
                      method: "POST",
                      headers: {
                        Authorization: `Bearer ${session.token}`,
                        "x-student-email": session.email,
                      },
                    });
                  } catch {
                    /* best-effort */
                  }
                  clearStudentSession();
                  router.replace("/");
                })();
              }}
            >
              Log out
            </button>
          </div>
        </aside>

        <div className="dash-main">
          <header className="dash-top">
            <button
              type="button"
              className="dash-menu"
              aria-label="Open menu"
              onClick={() => setSideOpen((v) => !v)}
            >
              <span />
              <span />
              <span />
            </button>
            <div className="dash-top-copy">
              <h1>{title}</h1>
              <p>{sub}</p>
            </div>
            <StudentNotificationBell session={session} />
          </header>

          {panel === "home-panel" ? (
            <section className="dash-panel is-active dash-home">
              <div className="dash-hero-banner">
                <div className="dash-hero-copy">
                  <p className="dash-kicker">Syncpedia</p>
                  <h2>Welcome back{session.name ? `, ${session.name.split(" ")[0]}` : ""}</h2>
                  <p>Your courses, roadmap, and applications — in one calm place.</p>
                </div>
                <div className="dash-hero-actions">
                  <button type="button" className="button button-orange" onClick={() => goPanel("courses-panel")}>
                    Browse courses
                  </button>
                  <button type="button" className="button button-dark" onClick={() => goPanel("roadmap-panel")}>
                    Open roadmap
                  </button>
                </div>
              </div>

              <ul className="dash-meta-line" aria-label="Your numbers">
                <li>
                  <strong>{owned.length}</strong>
                  <span>Courses</span>
                </li>
                <li>
                  <strong>{openApps}</strong>
                  <span>Open apps</span>
                </li>
                <li>
                  <strong>{certs.length}</strong>
                  <span>Certificates</span>
                </li>
              </ul>

              {featuredCourse && !ownedSlugs.has(featuredCourse.slug) ? (
                <article className="dash-featured-course">
                  <div>
                    <p className="dash-eyebrow">Recommended</p>
                    <h3>{featuredCourse.title}</h3>
                    <p>{featuredCourse.blurb}</p>
                    <p className="dash-price">{featuredCourse.price || "₹16,000/-"}</p>
                  </div>
                  <div className="dash-hero-actions">
                    <BuyCourseButton
                      slug={
                        featuredCourse.slug === "cybersecurity-ethical-hacking-pro"
                          ? "cybersecurity-ethical-hacking-pro-foundation"
                          : featuredCourse.slug
                      }
                      title={featuredCourse.title}
                      className="button button-orange"
                    />
                    <Link className="button" href={`/courses/${featuredCourse.slug}`}>
                      Details
                    </Link>
                  </div>
                </article>
              ) : null}

              {apps.slice(0, 3).length ? (
                <div className="dash-apps-list">
                  <div className="dash-section-head">
                    <h3>Recent applications</h3>
                    <button type="button" className="dash-text-link" onClick={() => goPanel("apps-panel")}>
                      View all
                    </button>
                  </div>
                  {apps.slice(0, 3).map((a) => {
                    const meta = appStatusMeta(a.status);
                    return (
                      <article key={a.id} className={`dash-app-card is-${meta.tone}`}>
                        <div className="dash-app-card-top">
                          <strong>{a.jobTitle}</strong>
                          <span className={`dash-app-status is-${meta.tone}`}>{meta.label}</span>
                        </div>
                        <p className="dash-app-headline">{meta.headline}</p>
                        <small>{new Date(a.createdAt).toLocaleString()}</small>
                      </article>
                    );
                  })}
                </div>
              ) : (
                <div className="dash-empty">
                  <h3>No applications yet</h3>
                  <p>Apply to a Syncpedia role, or start with a course and roadmap.</p>
                  <div className="dash-hero-actions">
                    <button type="button" className="button button-orange" onClick={() => goPanel("jobs-panel")}>
                      Browse jobs
                    </button>
                    <button type="button" className="button" onClick={() => goPanel("courses-panel")}>
                      Browse courses
                    </button>
                  </div>
                </div>
              )}
            </section>
          ) : null}

          {panel === "profile-panel" && profile ? (
            <section className="dash-panel is-active">
              <StudentProfileCard profile={profile} />
              <p style={{ marginTop: "1rem" }}>
                <button type="button" className="button button-dark" onClick={() => goPanel("settings-panel")}>
                  Edit profile
                </button>
              </p>
              <div className="dash-soft-sell">
                <strong>Ready for the next step?</strong>
                <p>Complete profiles convert better on Syncpedia jobs — and courses unlock certificates on your roadmap.</p>
                <div className="dash-hero-actions">
                  <button type="button" className="button button-orange" onClick={() => goPanel("courses-panel")}>
                    Browse courses
                  </button>
                  <button type="button" className="button" onClick={() => goPanel("jobs-panel")}>
                    Apply jobs
                  </button>
                </div>
              </div>
            </section>
          ) : null}

          {panel === "roadmap-panel" ? (
            <section className="dash-panel is-active">
              <RoadmapBuilder initialQuery={roadmapQuery} jobs={jobs} />
              <div className="dash-soft-sell">
                <strong>Courses power your roadmap</strong>
                <p>Unlock levels faster with a Syncpedia course — same ₹16,000 path across the catalog.</p>
                <div className="dash-hero-actions">
                  <button type="button" className="button button-orange" onClick={() => goPanel("courses-panel")}>
                    Browse courses
                  </button>
                  <a className="button" href={appUrl("/")} target="_blank" rel="noreferrer">
                    Open community
                  </a>
                </div>
              </div>
            </section>
          ) : null}

          {panel === "my-courses-panel" ? (
            <section className="dash-panel is-active">
              {!owned.length ? (
                <div className="dash-empty">
                  <h3>No purchases yet</h3>
                  <p>Every Syncpedia course is ₹16,000 — curriculum, live path, and certificate milestones.</p>
                  <button type="button" className="button button-orange" onClick={() => goPanel("courses-panel")}>
                    Browse courses
                  </button>
                </div>
              ) : (
                <div className="dash-owned-grid">
                  {owned.map((c) => {
                    const meta = COURSES.find((x) => x.slug === c.slug);
                    return (
                      <article key={c.slug} className="dash-owned-card">
                        <strong>{c.title || meta?.title || c.slug}</strong>
                        <small>
                          Owned
                          {c.createdAt ? ` · ${new Date(c.createdAt).toLocaleDateString()}` : ""}
                          {typeof c.amount === "number" ? ` · ₹${c.amount}` : ""}
                        </small>
                        <div className="dash-course-actions">
                          <Link href={`/courses/${c.slug}`}>View</Link>
                          {hasCurriculumPdf(c.slug) ? (
                            <OpenCurriculumButton
                              slug={c.slug}
                              title={c.title || meta?.title || c.slug}
                              className="button button-dark"
                              label="View Curriculum"
                            />
                          ) : null}
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          ) : null}

          {panel === "courses-panel" ? (
            <section className="dash-panel is-active">
              <div className="dash-soft-sell" style={{ marginTop: 0, marginBottom: 16 }}>
                <strong>Every course · ₹16,000</strong>
                <p>Buy with Razorpay, open curriculum anytime, and climb the Future Roadmap for certificates.</p>
                <a className="button" href={appUrl("/")} target="_blank" rel="noreferrer">
                  Also explore community
                </a>
              </div>
              <div className="dash-toolbar">
                <input
                  type="search"
                  placeholder="Search courses…"
                  aria-label="Search courses"
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                />
                <span className="dash-count">{filtered.length} courses</span>
              </div>
              <div className="dash-course-grid">
                {filtered.map((course) => (
                  <article key={course.slug} className="dash-course-card">
                    <Image src={course.photo} alt="" width={120} height={90} />
                    <div>
                      <p className="dash-course-meta">
                        {ownedSlugs.has(course.slug) ? "Owned · " : ""}
                        {course.price || "₹16,000/-"} · {course.level || "All levels"} · {course.duration || ""}
                      </p>
                      <h3>{course.title}</h3>
                      <p>{course.blurb}</p>
                      <div className="dash-course-actions">
                        <Link href={`/courses/${course.slug}`}>View</Link>
                        {hasCurriculumPdf(course.slug) ? (
                          <OpenCurriculumButton
                            slug={course.slug}
                            title={course.title}
                            className="button button-dark"
                            label="View Curriculum"
                          />
                        ) : null}
                        {ownedSlugs.has(course.slug) ? (
                          <button type="button" className="button" onClick={() => goPanel("my-courses-panel")}>
                            In library
                          </button>
                        ) : (
                          <BuyCourseButton
                            slug={
                              course.slug === "cybersecurity-ethical-hacking-pro"
                                ? "cybersecurity-ethical-hacking-pro-foundation"
                                : course.slug
                            }
                            title={course.title}
                            className="button button-orange"
                          />
                        )}
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          ) : null}

          {panel === "jobs-panel" ? (
            <section className="dash-panel is-active">
              <div className="dash-jobs-hero">
                <p className="script-label">Careers at Syncpedia</p>
                <h2>Build with us in Madhapur</h2>
                <p>Full-time BDA roles, paid internships, and HR seats, all inside Syncpedia.</p>
                <div className="dash-hero-actions" style={{ marginTop: 14 }}>
                  <a className="button button-dark" href={appInternshipsUrl()} target="_blank" rel="noreferrer">
                    More internships
                  </a>
                  <button type="button" className="button" onClick={() => goPanel("courses-panel")}>
                    Upskill with a course
                  </button>
                </div>
              </div>
              <div className="dash-job-grid">
                {jobs.map((job) => (
                  <article key={job.id} className={`dash-job-card accent-${job.accent || "orange"}`}>
                    <div className="dash-job-top">
                      <span className="dash-job-badge">{job.badge || "Open"}</span>
                      <span>{job.openings || 1} openings</span>
                    </div>
                    <h3>{job.title}</h3>
                    <p className="dash-job-type">
                      {job.type} · {job.location || "Syncpedia"}
                    </p>
                    <ul>
                      <li>
                        <strong>Pay:</strong> {job.pay || "-"}
                      </li>
                      <li>
                        <strong>Incentives:</strong> {job.incentives || "-"}
                      </li>
                      <li>
                        <strong>Duration:</strong> {job.duration || "-"}
                      </li>
                    </ul>
                    <p>{(job.highlights && job.highlights[0]) || job.about || ""}</p>
                    <Link className="button button-orange" href={`/students/job-apply?job=${encodeURIComponent(job.id)}`}>
                      Apply now
                    </Link>
                  </article>
                ))}
              </div>
              <div className="dash-soft-sell">
                <strong>Standing out on applications</strong>
                <p>Students with Syncpedia coursework and certificates get shortlisted faster. Pair a role apply with a course buy.</p>
                <button type="button" className="button button-orange" onClick={() => goPanel("courses-panel")}>
                  See courses · ₹16,000
                </button>
              </div>
            </section>
          ) : null}

          {panel === "apps-panel" ? (
            <section className="dash-panel is-active">
              {!apps.length ? (
                <div className="dash-empty">
                  <h3>No applications yet</h3>
                  <p>Apply to Syncpedia openings — or strengthen your profile with a paid course first.</p>
                  <div className="dash-hero-actions">
                    <button type="button" className="button button-orange" onClick={() => goPanel("jobs-panel")}>
                      Browse jobs
                    </button>
                    <button type="button" className="button button-dark" onClick={() => goPanel("courses-panel")}>
                      Upskill first
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="dash-apps-legend" aria-label="Status guide">
                    <span className="dash-apps-legend-item is-new">Received</span>
                    <span className="dash-apps-legend-item is-review">Under review</span>
                    <span className="dash-apps-legend-item is-shortlist">Shortlisted</span>
                    <span className="dash-apps-legend-item is-selected">Selected</span>
                    <span className="dash-apps-legend-item is-rejected">Not selected</span>
                  </div>
                  <div className="dash-apps-list">
                    {apps.map((a) => {
                      const meta = appStatusMeta(a.status);
                      return (
                        <article key={a.id} className={`dash-app-card is-${meta.tone}`}>
                          <div className="dash-app-card-top">
                            <div>
                              <p className="dash-app-kicker">Syncpedia hiring</p>
                              <h3>{a.jobTitle}</h3>
                            </div>
                            <span className={`dash-app-status is-${meta.tone}`}>{meta.label}</span>
                          </div>
                          <p className="dash-app-headline">{meta.headline}</p>
                          <p className="dash-app-detail">{meta.detail}</p>
                          {meta.tone === "rejected" ? (
                            <ol className="dash-app-pipeline is-rejected" aria-label="Outcome">
                              <li className="is-done">Received</li>
                              <li className="is-current">Not selected</li>
                            </ol>
                          ) : (
                            <ol className="dash-app-pipeline" aria-label="Application progress">
                              {APP_PIPELINE.map((label, idx) => (
                                <li
                                  key={label}
                                  className={
                                    idx < meta.step
                                      ? "is-done"
                                      : idx === meta.step
                                        ? "is-current"
                                        : ""
                                  }
                                >
                                  {label}
                                </li>
                              ))}
                            </ol>
                          )}
                          <div className="dash-app-meta">
                            <small>
                              Applied {new Date(a.createdAt).toLocaleString()}
                              {a.updatedAt ? ` · Updated ${new Date(a.updatedAt).toLocaleString()}` : ""}
                            </small>
                            {a.resumeName ? <small>Resume: {a.resumeName}</small> : null}
                          </div>
                          {meta.tone === "rejected" || meta.tone === "selected" ? (
                            <div className="dash-app-actions">
                              <button
                                type="button"
                                className="button button-dark"
                                onClick={() => goPanel("jobs-panel")}
                              >
                                {meta.tone === "selected" ? "See other openings" : "Apply to another role"}
                              </button>
                              {meta.tone === "rejected" ? (
                                <button
                                  type="button"
                                  className="button button-orange"
                                  onClick={() => goPanel("courses-panel")}
                                >
                                  Upskill with a course
                                </button>
                              ) : null}
                            </div>
                          ) : null}
                        </article>
                      );
                    })}
                  </div>
                </>
              )}
            </section>
          ) : null}

          {panel === "certs-panel" ? (
            <section className="dash-panel is-active">
              {!certs.length ? (
                <div className="dash-empty">
                  <h3>No certificates yet</h3>
                  <p>Buy a Syncpedia course and complete roadmap levels to unlock milestone certificates.</p>
                  <div className="dash-hero-actions">
                    <button type="button" className="button button-orange" onClick={() => goPanel("courses-panel")}>
                      Browse courses
                    </button>
                    <button type="button" className="button button-dark" onClick={() => goPanel("roadmap-panel")}>
                      Open roadmap
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="dash-cert-list">
                    {certs.map((c) => (
                      <article key={c.id} className="dash-cert-card">
                        <strong>{c.title}</strong>
                        <small>
                          {c.trackId || "Roadmap"}
                          {c.issuedAt ? ` · ${new Date(c.issuedAt).toLocaleDateString()}` : ""}
                        </small>
                      </article>
                    ))}
                  </div>
                  <div className="dash-soft-sell">
                    <strong>Keep stacking credentials</strong>
                    <p>Add another Syncpedia course to unlock the next certificate ladder.</p>
                    <button type="button" className="button button-orange" onClick={() => goPanel("courses-panel")}>
                      Browse courses
                    </button>
                  </div>
                </>
              )}
            </section>
          ) : null}

          {panel === "settings-panel" ? (
            <section className="dash-panel is-active">
              <form className="dash-settings-form" onSubmit={saveSettings}>
                <label>
                  Full name
                  <input value={editName} onChange={(e) => setEditName(e.target.value)} required maxLength={120} />
                </label>
                <label>
                  Email
                  <input value={session.email} readOnly disabled />
                </label>
                <label>
                  Phone
                  <input value={editPhone} onChange={(e) => setEditPhone(e.target.value)} required maxLength={15} />
                </label>
                <label>
                  College / university <span className="apply-required">*</span>
                  <input
                    value={editCollege}
                    onChange={(e) => setEditCollege(e.target.value)}
                    required
                    minLength={2}
                    maxLength={160}
                    placeholder="Your college / university"
                    autoComplete="organization"
                    aria-required="true"
                  />
                </label>
                <div className="dash-settings-row">
                  <label>
                    Pass-out year
                    <select value={editYear} onChange={(e) => setEditYear(e.target.value)} required>
                      <option value="">Select year</option>
                      {YEARS.map((y) => (
                        <option key={y} value={y}>
                          {y}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Degree
                    <select value={editDegree} onChange={(e) => setEditDegree(e.target.value)} required>
                      <option value="">Select degree</option>
                      {DEGREES.map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                <label>
                  Resume (optional update, max 5 MB)
                  <input
                    type="file"
                    accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                    onChange={(e) => setEditResume(e.target.files?.[0] || null)}
                  />
                  {profile?.resumeName ? <small>Current: {profile.resumeName}</small> : null}
                </label>
                <button type="submit" className="button button-orange" disabled={settingsSaving}>
                  {settingsSaving ? "Saving…" : "Save changes"}
                </button>
                {settingsStatus ? <p role="status">{settingsStatus}</p> : null}
              </form>
            </section>
          ) : null}
        </div>
      </div>
    </div>
  );
}
