"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { appsApiBase } from "@/lib/api";

type StudentRow = {
  id: string;
  publicId: string;
  name: string;
  email: string;
  phone: string;
  collegeName: string;
  collegeCity: string;
  collegeState: string;
  degree: string;
  branch: string;
  year: string;
  campusCode: string;
  city: string;
  state: string;
  createdAt: string;
  attemptStatus: string;
  score: number | null;
  maxScore: number | null;
  rank: number | null;
  scholarship: string;
};

type CollegeRow = {
  id: string;
  slug: string;
  name: string;
  city: string;
  state: string;
  university: string;
  status: string;
};

type RequestRow = {
  id: string;
  collegeName: string;
  university: string;
  city: string;
  state: string;
  contactName: string;
  officialEmail: string;
  phone: string;
  status: string;
  createdAt: string;
};

type QuestionRow = {
  id: string;
  category: string;
  difficulty: string;
  prompt: string;
  optionsCount: number;
  marks: number;
  examMonth: string;
  status: string;
  createdAt: string;
};

type CycleRow = {
  id: string;
  slug: string;
  label: string;
  month?: number;
  year?: number;
  status: string;
  statusOverride: string;
  published: boolean;
  registrationStartsAt?: string;
  examStartsAt?: string;
  examEndsAt?: string;
  resultsAt?: string;
  leaderboardAt?: string;
  cohortApplyStartsAt?: string;
  cohortStartsAt?: string;
  capstoneAt?: string;
  internshipAt?: string;
  durationLabel?: string;
  cohortBannerTitle?: string;
  cohortBannerCode?: string;
  registrationEndsAt?: string;
};

type Overview = {
  cycle?: CycleRow & { statusLabel?: string };
  students?: number;
  colleges?: number;
  questions?: number;
  attempts?: number;
  results?: number;
  collegeRequests?: number;
  cycles?: CycleRow[];
  recentStudents?: StudentRow[];
  openCollegeRequests?: RequestRow[];
  campusCodes?: { id: string; code: string; collegeName: string; cycleLabel: string; active: boolean }[];
};

type CyberLeadRow = {
  id: string;
  kind: "register" | "partner";
  name: string;
  email: string;
  phone: string;
  college: string;
  detail: string;
  status: string;
  score: number | null;
  rank: number | null;
  sourceUrl: string;
  createdAt: string;
};

type Section = "overview" | "leads" | "registrants" | "colleges" | "requests" | "questions" | "launch" | "content";

const SECTIONS: { id: Section; label: string }[] = [
  { id: "overview", label: "Overview" },
  { id: "leads", label: "Leads" },
  { id: "registrants", label: "Registrants" },
  { id: "colleges", label: "Colleges" },
  { id: "requests", label: "College requests" },
  { id: "questions", label: "Questions" },
  { id: "launch", label: "Launch / cycle" },
  { id: "content", label: "Site content" },
];

type SiteContentForm = {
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

const EMPTY_CONTENT: SiteContentForm = {
  heroKicker: "",
  heroTitleLine1: "",
  heroTitleEm: "",
  heroLead: "",
  heroPointsHeading: "",
  heroSupportExtra: "",
  heroTrainingNote: "",
  ctaLeaderboard: "",
  ctaApply: "",
  trustLine: "",
  resultsCardLabel: "",
  resultsWaitingText: "",
  partnerHeading: "",
  partnerCta: "",
  posterDemoLabel: "",
  posterRegisterLabel: "",
  posterApplyCta: "",
  posterSiteUrl: "",
  posterTitleSuffix: "",
  posterTicker: "",
  posterFeature1: "",
  posterFeature2: "",
  posterFeature3: "",
  posterFeature4: "",
  howTitle: "",
  howSubtitle: "",
  howSteps: "",
  howCta: "",
  leaderboardKicker: "",
  leaderboardTitle: "",
  leaderboardIntro: "",
  collegesKicker: "",
  collegesTitle: "",
  collegesIntro: "",
  challengeKicker: "",
  challengeTitle: "",
  challengeIntro: "",
  applyKicker: "",
  applyTitle: "",
  applyIntro: "",
};

type ContentPage = "home" | "poster" | "how" | "leaderboard" | "colleges" | "challenge" | "apply";

const CONTENT_PAGES: { id: ContentPage; label: string }[] = [
  { id: "home", label: "Home" },
  { id: "poster", label: "Poster" },
  { id: "how", label: "How it works" },
  { id: "leaderboard", label: "Leaderboard" },
  { id: "colleges", label: "Colleges" },
  { id: "challenge", label: "Challenge" },
  { id: "apply", label: "Apply" },
];

function parseSupportGroups(raw: string, _cycleLabel: string) {
  const t = String(raw || "").trim();
  const lines = t
    ? t.includes("\n")
      ? t.split("\n").map((x) => x.trim()).filter(Boolean)
      : t.split("·").map((x) => x.trim()).filter(Boolean)
    : [];
  type Group = { title: string; details: string[] };
  const groups: Group[] = [];
  for (const rawLine of lines) {
    const isDetail = rawLine.startsWith("::") || rawLine.startsWith(">");
    const text = rawLine.replace(/^(::|>)\s*/, "").replace(/^\*\s*/, "").trim();
    if (!text) continue;
    if (isDetail) {
      if (!groups.length) continue;
      groups[groups.length - 1]!.details.push(text);
      continue;
    }
    groups.push({ title: text, details: [] });
  }
  return groups;
}

function SiteContentPreview({
  page,
  content,
  cycleLabel,
}: {
  page: ContentPage;
  content: SiteContentForm;
  cycleLabel: string;
}) {
  if (page === "home") {
    const groups = parseSupportGroups(content.heroSupportExtra, cycleLabel);
    return (
      <div className="admin-cs-preview-home">
        <p className="admin-cs-preview-kicker">{content.heroKicker || "Kicker"}</p>
        <h3>
          {content.heroTitleLine1 || "Title"}
          <br />
          <em>{content.heroTitleEm || "Highlight"}</em>
        </h3>
        <div className="admin-cs-preview-lead">
          {(content.heroLead || "About this application…")
            .split(/\n+/)
            .map((x) => x.trim())
            .filter(Boolean)
            .map((para) => (
              <p key={para}>{para}</p>
            ))}
        </div>
        <h4 className="admin-cs-preview-points-heading">
          {content.heroPointsHeading || "Scholarships"}
        </h4>
        <ul className="admin-cs-preview-points">
          {groups.map((g) => (
            <li key={g.title}>
              <strong>{g.title}</strong>
              {g.details.length ? (
                <ul className="admin-cs-preview-subpoints">
                  {g.details.map((d) => (
                    <li key={d}>{d}</li>
                  ))}
                </ul>
              ) : null}
            </li>
          ))}
        </ul>
        {content.heroTrainingNote ? (
          <p className="admin-cs-preview-training">{content.heroTrainingNote}</p>
        ) : null}
        <div className="admin-cs-preview-ctas">
          <span className="is-lime">{content.ctaLeaderboard || "Leaderboard"}</span>
          <span className="is-ghost">{content.ctaApply || "Apply"}</span>
        </div>
        <p className="admin-cs-preview-trust">{content.trustLine || "Trust line"}</p>
        {content.resultsWaitingText ? (
          <p className="admin-cs-preview-trust">{content.resultsWaitingText}</p>
        ) : null}
        <div className="admin-cs-preview-partner">
          <strong>{content.partnerHeading || "Partner heading"}</strong>
          <span>{content.partnerCta || "Partner CTA"}</span>
        </div>
      </div>
    );
  }
  if (page === "poster") {
    const features = [
      content.posterFeature1,
      content.posterFeature2,
      content.posterFeature3,
      content.posterFeature4,
    ].filter(Boolean);
    return (
      <div className="admin-cs-preview-poster">
        <p className="admin-cs-preview-kicker">#cybersync</p>
        <h3>
          COHORT
          <br />
          <em>{content.posterTitleSuffix || "Registration starts!"}</em>
        </h3>
        <p>{content.posterDemoLabel || "Demo line"}</p>
        {content.posterTicker ? (
          <p className="admin-cs-preview-trust">
            Scroll bar: {content.posterTicker.split("\n").filter((x) => x.trim()).join(" · ")}
          </p>
        ) : (
          <p className="admin-cs-preview-trust">Scroll bar: auto from cycle (or add lines below)</p>
        )}
        <p>
          <strong>{content.posterRegisterLabel || "Register"}</strong>
        </p>
        <span className="is-lime">{content.posterApplyCta || "Apply"}</span>
        <p className="admin-cs-preview-trust">{content.posterSiteUrl || "cyber.syncpedia.in"}</p>
        <ul className="admin-cs-preview-points">
          {features.map((f) => (
            <li key={f}>{f}</li>
          ))}
        </ul>
      </div>
    );
  }
  if (page === "how") {
    const list = String(content.howSteps || "")
      .split("\n")
      .map((x) => x.trim())
      .filter(Boolean);
    return (
      <div className="admin-cs-preview-home">
        <h3>{content.howTitle || "How it works"}</h3>
        <p className="admin-cs-preview-lead">{content.howSubtitle || "Subtitle…"}</p>
        <ul className="admin-cs-preview-points">
          {list.map((s, i) => (
            <li key={`${i}-${s}`}>
              {String(i + 1).padStart(2, "0")} · {s}
            </li>
          ))}
        </ul>
        <div className="admin-cs-preview-ctas">
          <span className="is-lime">{content.howCta || "CTA"}</span>
        </div>
      </div>
    );
  }
  if (page === "leaderboard") {
    return (
      <div className="admin-cs-preview-home">
        <p className="admin-cs-preview-kicker">{content.leaderboardKicker || "Leaderboard"}</p>
        <h3>{content.leaderboardTitle || "Cohort exam leaderboard"}</h3>
        <p className="admin-cs-preview-lead">{content.leaderboardIntro || "Intro…"}</p>
      </div>
    );
  }
  if (page === "colleges") {
    return (
      <div className="admin-cs-preview-home">
        <p className="admin-cs-preview-kicker">{content.collegesKicker || "Colleges"}</p>
        <h3>{content.collegesTitle || "College ranks"}</h3>
        <p className="admin-cs-preview-lead">{content.collegesIntro || "Intro…"}</p>
      </div>
    );
  }
  if (page === "challenge") {
    return (
      <div className="admin-cs-preview-home">
        <p className="admin-cs-preview-kicker">{content.challengeKicker || "Challenge"}</p>
        <h3>{content.challengeTitle || "Monthly challenge"}</h3>
        <p className="admin-cs-preview-lead">{content.challengeIntro || "Intro…"}</p>
      </div>
    );
  }
  return (
    <div className="admin-cs-preview-home">
      <p className="admin-cs-preview-kicker">{content.applyKicker || "Apply"}</p>
      <h3>{content.applyTitle || "Apply for the next cohort"}</h3>
      <p className="admin-cs-preview-lead">{content.applyIntro || "Intro…"}</p>
    </div>
  );
}

const CYCLE_STATUSES = [
  "REGISTRATION_OPEN",
  "EXAM_LIVE",
  "EXAM_CLOSED",
  "RESULTS_LIVE",
  "COHORT_APPLICATIONS_OPEN",
  "COHORT_IN_PROGRESS",
  "CAPSTONE_WEEK",
  "INTERNSHIP_SELECTION",
];

function authHeaders(token: string): HeadersInit {
  return { Authorization: `Bearer ${token}`, Accept: "application/json" };
}

function csvEscape(v: unknown) {
  const s = String(v ?? "");
  if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

function downloadCsv(filename: string, rows: Record<string, unknown>[]) {
  if (!rows.length) return;
  const keys = Object.keys(rows[0]);
  const body = [
    keys.join(","),
    ...rows.map((r) => keys.map((k) => csvEscape(r[k])).join(",")),
  ].join("\n");
  const blob = new Blob([`\uFEFF${body}\n`], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function toDateInput(iso?: string) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toISOString().slice(0, 10);
}

function fromDateInput(v: string) {
  if (!v.trim()) return "";
  return new Date(`${v.trim()}T12:00:00.000Z`).toISOString();
}

export function AdminCyberSyncPanel({ token }: { token: string }) {
  const [section, setSection] = useState<Section>("overview");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [overview, setOverview] = useState<Overview | null>(null);
  const [students, setStudents] = useState<StudentRow[]>([]);
  const [colleges, setColleges] = useState<CollegeRow[]>([]);
  const [requests, setRequests] = useState<RequestRow[]>([]);
  const [questions, setQuestions] = useState<QuestionRow[]>([]);
  const [leads, setLeads] = useState<CyberLeadRow[]>([]);
  const [leadCounts, setLeadCounts] = useState({ registrants: 0, partners: 0, crm: 0 });
  const [leadQ, setLeadQ] = useState("");
  const [studentQ, setStudentQ] = useState("");
  const [siteContent, setSiteContent] = useState<SiteContentForm>(EMPTY_CONTENT);
  const [contentPage, setContentPage] = useState<ContentPage>("home");
  const [collegeQ, setCollegeQ] = useState("");
  const [questionQ, setQuestionQ] = useState("");
  const [statusOverride, setStatusOverride] = useState("REGISTRATION_OPEN");
  const [cycleForm, setCycleForm] = useState({
    year: String(new Date().getUTCFullYear()),
    month: String(new Date().getUTCMonth() + 1),
    label: "",
    durationLabel: "14 weeks",
    cohortBannerTitle: "COHORT 1",
    cohortBannerCode: "COHORT 1.1",
    registrationEndsAt: "",
    registrationStartsAt: "",
    examStartsAt: "",
    examEndsAt: "",
    resultsAt: "",
    leaderboardAt: "",
    cohortApplyStartsAt: "",
    cohortStartsAt: "",
    capstoneAt: "",
    internshipAt: "",
  });
  const [newCollege, setNewCollege] = useState({ name: "", city: "Hyderabad", state: "Telangana", university: "" });
  const [newQuestion, setNewQuestion] = useState({
    category: "Cybersecurity Fundamentals",
    difficulty: "Beginner",
    prompt: "",
    options: "Option A\nOption B\nOption C\nOption D",
    correctIndex: "0",
    marks: "1",
  });
  const [campusCollegeId, setCampusCollegeId] = useState("");

  const api = useCallback(
    async (path: string, init?: RequestInit) => {
      const res = await fetch(`${appsApiBase()}${path}`, {
        ...init,
        headers: {
          ...authHeaders(token),
          ...(init?.body ? { "Content-Type": "application/json" } : {}),
          ...(init?.headers || {}),
        },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Request failed");
      return data;
    },
    [token],
  );

  const refreshOverview = useCallback(async () => {
    const data = (await api("/api/admin/cybersync/overview")) as Overview;
    setOverview(data);
    const c = data.cycle;
    if (c?.statusOverride || c?.status) {
      setStatusOverride(String(c.statusOverride || c.status));
    }
    if (c) {
      setCycleForm({
        year: String(c.year || new Date().getUTCFullYear()),
        month: String(c.month || new Date().getUTCMonth() + 1),
        label: c.label || "",
        durationLabel: c.durationLabel || "14 weeks",
        cohortBannerTitle: c.cohortBannerTitle || "COHORT 1",
        cohortBannerCode: c.cohortBannerCode || "COHORT 1.1",
        registrationEndsAt: toDateInput(c.registrationEndsAt),
        registrationStartsAt: toDateInput(c.registrationStartsAt),
        examStartsAt: toDateInput(c.examStartsAt),
        examEndsAt: toDateInput(c.examEndsAt),
        resultsAt: toDateInput(c.resultsAt),
        leaderboardAt: toDateInput(c.leaderboardAt),
        cohortApplyStartsAt: toDateInput(c.cohortApplyStartsAt),
        cohortStartsAt: toDateInput(c.cohortStartsAt),
        capstoneAt: toDateInput(c.capstoneAt),
        internshipAt: toDateInput(c.internshipAt),
      });
    }
  }, [api]);

  const refreshStudents = useCallback(async () => {
    const data = await api(`/api/admin/cybersync/students?q=${encodeURIComponent(studentQ)}`);
    setStudents(data.students || []);
  }, [api, studentQ]);

  const refreshColleges = useCallback(async () => {
    const data = await api(`/api/admin/cybersync/colleges?q=${encodeURIComponent(collegeQ)}`);
    setColleges(data.colleges || []);
  }, [api, collegeQ]);

  const refreshRequests = useCallback(async () => {
    const data = await api("/api/admin/cybersync/college-requests");
    setRequests(data.requests || []);
  }, [api]);

  const refreshQuestions = useCallback(async () => {
    const data = await api(`/api/admin/cybersync/questions?q=${encodeURIComponent(questionQ)}`);
    setQuestions(data.questions || []);
  }, [api, questionQ]);

  const refreshLeads = useCallback(async () => {
    const data = await api(`/api/admin/cybersync/leads?q=${encodeURIComponent(leadQ)}`);
    setLeads(data.leads || []);
    setLeadCounts(data.counts || { registrants: 0, partners: 0, crm: 0 });
  }, [api, leadQ]);

  const refreshContent = useCallback(async () => {
    const data = await api("/api/admin/cybersync/content");
    setSiteContent({ ...EMPTY_CONTENT, ...(data.content || {}) });
  }, [api]);

  const refreshAll = useCallback(async () => {
    setBusy(true);
    setMsg("");
    try {
      await refreshOverview();
      if (section === "leads") await refreshLeads();
      if (section === "registrants") await refreshStudents();
      if (section === "colleges" || section === "launch") await refreshColleges();
      if (section === "requests") await refreshRequests();
      if (section === "questions") await refreshQuestions();
      if (section === "content") await refreshContent();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Failed to load CyberSync admin data");
    } finally {
      setBusy(false);
    }
  }, [refreshOverview, refreshLeads, refreshStudents, refreshColleges, refreshRequests, refreshQuestions, refreshContent, section]);

  useEffect(() => {
    void refreshAll();
  }, [refreshAll]);

  useEffect(() => {
    if (section !== "registrants") return;
    const t = window.setTimeout(() => {
      void refreshStudents().catch((e) => setMsg(e.message));
    }, 200);
    return () => window.clearTimeout(t);
  }, [studentQ, section, refreshStudents]);

  useEffect(() => {
    if (section !== "leads") return;
    const t = window.setTimeout(() => {
      void refreshLeads().catch((e) => setMsg(e.message));
    }, 200);
    return () => window.clearTimeout(t);
  }, [leadQ, section, refreshLeads]);

  useEffect(() => {
    if (section !== "colleges" && section !== "launch") return;
    const t = window.setTimeout(() => {
      void refreshColleges().catch((e) => setMsg(e.message));
    }, 200);
    return () => window.clearTimeout(t);
  }, [collegeQ, section, refreshColleges]);

  useEffect(() => {
    if (section !== "questions") return;
    const t = window.setTimeout(() => {
      void refreshQuestions().catch((e) => setMsg(e.message));
    }, 200);
    return () => window.clearTimeout(t);
  }, [questionQ, section, refreshQuestions]);

  const collegeOptions = useMemo(
    () => colleges.map((c) => ({ id: c.id, label: `${c.name} · ${c.city}` })),
    [colleges],
  );

  async function run(action: () => Promise<void>, okMsg: string) {
    setBusy(true);
    setMsg("");
    try {
      await action();
      setMsg(okMsg);
      await refreshAll();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Action failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="app-panel is-active admin-panel-pro admin-cyber">
      <nav className="admin-cyber-nav" aria-label="CyberSync sections">
        {SECTIONS.map((s) => (
          <button
            key={s.id}
            type="button"
            role="tab"
            aria-selected={section === s.id}
            className={`admin-cyber-nav-btn${section === s.id ? " is-active" : ""}`}
            onClick={() => setSection(s.id)}
          >
            {s.label}
          </button>
        ))}
      </nav>

      {msg ? <p className="admin-inline-note">{msg}</p> : null}

      <div className="admin-cyber-body">
      {section === "overview" ? (
        <>
          <div className="admin-stats admin-stats--cyber">
            <button
              type="button"
              className="admin-stat admin-stat--orange is-clickable"
              onClick={() => setSection("leads")}
            >
              <strong>{overview?.students ?? "—"}</strong>
              <span>Registrants</span>
            </button>
            <button
              type="button"
              className="admin-stat admin-stat--green is-clickable"
              onClick={() => setSection("colleges")}
            >
              <strong>{overview?.colleges ?? "—"}</strong>
              <span>Colleges</span>
            </button>
            <button
              type="button"
              className="admin-stat admin-stat--blue is-clickable"
              onClick={() => setSection("questions")}
            >
              <strong>{overview?.questions ?? "—"}</strong>
              <span>Active questions</span>
            </button>
            <button
              type="button"
              className="admin-stat admin-stat--ink is-clickable"
              onClick={() => setSection("launch")}
            >
              <strong>{overview?.results ?? "—"}</strong>
              <span>Results</span>
            </button>
            <button
              type="button"
              className="admin-stat admin-stat--orange is-clickable"
              onClick={() => setSection("registrants")}
            >
              <strong>{overview?.attempts ?? "—"}</strong>
              <span>Attempts</span>
            </button>
            <button
              type="button"
              className="admin-stat admin-stat--green is-clickable"
              onClick={() => setSection("requests")}
            >
              <strong>{overview?.collegeRequests ?? "—"}</strong>
              <span>Open college requests</span>
            </button>
          </div>

          <div className="admin-cyber-split">
            <div className="admin-card">
              <p className="script-label">Current cycle</p>
              <h4>
                {overview?.cycle?.label || "—"} ·{" "}
                {String(overview?.cycle?.status || overview?.cycle?.statusOverride || "").replace(/_/g, " ")}
              </h4>
              <p className="admin-cyber-meta">Slug: {overview?.cycle?.slug || "—"}</p>
              <div className="admin-cyber-actions" style={{ marginTop: 12 }}>
                <button type="button" className="button button-dark" onClick={() => setSection("launch")}>
                  Edit cycle / publish
                </button>
                <button type="button" className="button button-orange" onClick={() => setSection("leads")}>
                  Open leads
                </button>
              </div>
            </div>
            <div className="admin-card">
              <p className="script-label">Quick ops</p>
              <ul className="admin-cyber-quick">
                <li>
                  <button type="button" onClick={() => setSection("leads")}>
                    Leads inbox
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => setSection("questions")}>
                    Exam questions
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => setSection("colleges")}>
                    Colleges board
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => setSection("content")}>
                    Site content (copy)
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => setSection("launch")}>
                    Launch / cohort dates
                  </button>
                </li>
              </ul>
            </div>
          </div>

          <div className="admin-table-wrap" style={{ marginTop: 16 }}>
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Recent registrant</th>
                  <th>College</th>
                  <th>When</th>
                </tr>
              </thead>
              <tbody>
                {(overview?.recentStudents || []).map((s) => (
                  <tr key={s.id}>
                    <td>
                      <strong>{s.name}</strong>
                      <div>{s.email}</div>
                    </td>
                    <td>{s.collegeName || "—"}</td>
                    <td>{s.createdAt ? new Date(s.createdAt).toLocaleString() : "—"}</td>
                  </tr>
                ))}
                {!overview?.recentStudents?.length ? (
                  <tr>
                    <td colSpan={3}>No registrants yet.</td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </>
      ) : null}

      {section === "leads" ? (
        <>
          <div className="admin-stats admin-stats--cyber" style={{ marginBottom: 12 }}>
            <div className="admin-stat admin-stat--orange">
              <strong>{leadCounts.registrants}</strong>
              <span>Exam registrants</span>
            </div>
            <div className="admin-stat admin-stat--green">
              <strong>{leadCounts.partners}</strong>
              <span>College partners</span>
            </div>
            <div className="admin-stat admin-stat--blue">
              <strong>{leadCounts.crm}</strong>
              <span>Synced to CRM Leads</span>
            </div>
          </div>
          <div className="admin-cyber-toolbar">
            <input
              value={leadQ}
              onChange={(e) => setLeadQ(e.target.value)}
              placeholder="Search leads by name, email, phone, college…"
            />
            <button
              type="button"
              className="button button-orange"
              disabled={busy}
              onClick={() =>
                void run(async () => {
                  await api("/api/admin/cybersync/leads/sync", { method: "POST", body: "{}" });
                  await refreshLeads();
                }, "CyberSync leads synced into main Leads CRM")
              }
            >
              Sync into main Leads
            </button>
            <button
              type="button"
              className="button button-dark"
              onClick={() =>
                downloadCsv(
                  `cybersync-leads-${new Date().toISOString().slice(0, 10)}.csv`,
                  leads as unknown as Record<string, unknown>[],
                )
              }
            >
              Export CSV
            </button>
          </div>
          <p className="admin-inline-note">
            New Apply + Partner form submissions appear here automatically, and also under Leads (surface: cyber).
          </p>
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Lead</th>
                  <th>Type</th>
                  <th>College</th>
                  <th>Detail</th>
                  <th>Status</th>
                  <th>When</th>
                </tr>
              </thead>
              <tbody>
                {leads.map((l) => (
                  <tr key={l.id}>
                    <td>
                      <strong>{l.name || "—"}</strong>
                      <div>
                        {l.email || "—"}
                        {l.phone ? ` · ${l.phone}` : ""}
                      </div>
                    </td>
                    <td>{l.kind === "register" ? "Exam register" : "College partner"}</td>
                    <td>{l.college || "—"}</td>
                    <td>{l.detail || "—"}</td>
                    <td>{l.status || "—"}</td>
                    <td>{l.createdAt ? new Date(l.createdAt).toLocaleString() : "—"}</td>
                  </tr>
                ))}
                {!leads.length ? (
                  <tr>
                    <td colSpan={6}>No CyberSync leads yet. New Apply / Partner forms will show here.</td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </>
      ) : null}

      {section === "registrants" ? (
        <>
          <div className="admin-cyber-toolbar">
            <input
              value={studentQ}
              onChange={(e) => setStudentQ(e.target.value)}
              placeholder="Search name, email, phone, college…"
            />
            <button
              type="button"
              className="button button-orange"
              onClick={() =>
                downloadCsv(
                  `cybersync-registrants-${new Date().toISOString().slice(0, 10)}.csv`,
                  students as unknown as Record<string, unknown>[],
                )
              }
            >
              Export CSV
            </button>
          </div>
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Contact</th>
                  <th>College</th>
                  <th>Academics</th>
                  <th>Exam</th>
                  <th>Registered</th>
                </tr>
              </thead>
              <tbody>
                {students.map((s) => (
                  <tr key={s.id}>
                    <td>
                      <strong>{s.name}</strong>
                      <div>{s.publicId}</div>
                    </td>
                    <td>
                      <div>{s.email}</div>
                      <div>{s.phone || "—"}</div>
                    </td>
                    <td>
                      <div>{s.collegeName || "—"}</div>
                      <div>
                        {s.collegeCity || s.city}
                        {s.collegeState || s.state ? `, ${s.collegeState || s.state}` : ""}
                      </div>
                      {s.campusCode ? <div>Code: {s.campusCode}</div> : null}
                    </td>
                    <td>
                      {s.degree || "—"} · {s.branch || "—"} · {s.year || "—"}
                    </td>
                    <td>
                      {s.attemptStatus}
                      {s.score != null ? ` · ${s.score}/${s.maxScore ?? "?"}` : ""}
                      {s.rank != null ? ` · #${s.rank}` : ""}
                      {s.scholarship ? ` · ${s.scholarship}` : ""}
                    </td>
                    <td>{s.createdAt ? new Date(s.createdAt).toLocaleString() : "—"}</td>
                  </tr>
                ))}
                {!students.length ? (
                  <tr>
                    <td colSpan={6}>No registrants match.</td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </>
      ) : null}

      {section === "colleges" ? (
        <>
          <div className="admin-cyber-toolbar">
            <input
              value={collegeQ}
              onChange={(e) => setCollegeQ(e.target.value)}
              placeholder="Search colleges…"
            />
          </div>
          <form
            className="admin-card admin-cyber-form"
            onSubmit={(e) => {
              e.preventDefault();
              void run(async () => {
                await api("/api/admin/cybersync/colleges", { method: "POST", body: JSON.stringify(newCollege) });
                setNewCollege({ name: "", city: "Hyderabad", state: "Telangana", university: "" });
              }, "College added.");
            }}
          >
            <p className="script-label">Add verified college</p>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(160px,1fr))", gap: 8 }}>
              <input
                required
                placeholder="College name"
                value={newCollege.name}
                onChange={(e) => setNewCollege({ ...newCollege, name: e.target.value })}
              />
              <input
                required
                placeholder="City"
                value={newCollege.city}
                onChange={(e) => setNewCollege({ ...newCollege, city: e.target.value })}
              />
              <select
                value={newCollege.state}
                onChange={(e) => setNewCollege({ ...newCollege, state: e.target.value })}
              >
                <option>Telangana</option>
                <option>Andhra Pradesh</option>
              </select>
              <input
                placeholder="University (optional)"
                value={newCollege.university}
                onChange={(e) => setNewCollege({ ...newCollege, university: e.target.value })}
              />
            </div>
            <button className="button button-orange" type="submit" disabled={busy}>
              Add college
            </button>
          </form>
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>College</th>
                  <th>Location</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {colleges.map((c) => (
                  <tr key={c.id}>
                    <td>
                      <strong>{c.name}</strong>
                      <div>{c.university || c.slug}</div>
                    </td>
                    <td>
                      {c.city}, {c.state}
                    </td>
                    <td>{c.status}</td>
                    <td style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                      {(["VERIFIED", "PENDING", "SUSPENDED"] as const).map((st) => (
                        <button
                          key={st}
                          type="button"
                          className="button button-dark"
                          disabled={busy || c.status === st}
                          onClick={() =>
                            void run(
                              async () => {
                                await api(`/api/admin/cybersync/colleges/${encodeURIComponent(c.id)}/status`, {
                                  method: "POST",
                                  body: JSON.stringify({ status: st }),
                                });
                              },
                              `College marked ${st}.`,
                            )
                          }
                        >
                          {st}
                        </button>
                      ))}
                    </td>
                  </tr>
                ))}
                {!colleges.length ? (
                  <tr>
                    <td colSpan={4}>No colleges found.</td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </>
      ) : null}

      {section === "requests" ? (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Request</th>
                <th>Contact</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {requests.map((r) => (
                <tr key={r.id}>
                  <td>
                    <strong>{r.collegeName}</strong>
                    <div>
                      {r.city}, {r.state}
                    </div>
                    <div>{r.university || "—"}</div>
                  </td>
                  <td>
                    <div>{r.contactName || "—"}</div>
                    <div>{r.officialEmail || "—"}</div>
                    <div>{r.phone || "—"}</div>
                  </td>
                  <td>{r.status}</td>
                  <td style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                    <button
                      type="button"
                      className="button button-orange"
                      disabled={busy}
                      onClick={() =>
                        void run(async () => {
                          await api(`/api/admin/cybersync/college-requests/${encodeURIComponent(r.id)}/resolve`, {
                            method: "POST",
                            body: JSON.stringify({ status: "APPROVED", createCollege: true }),
                          });
                        }, "Request approved and college created.")
                      }
                    >
                      Approve + create
                    </button>
                    <button
                      type="button"
                      className="button button-dark"
                      disabled={busy}
                      onClick={() =>
                        void run(async () => {
                          await api(`/api/admin/cybersync/college-requests/${encodeURIComponent(r.id)}/resolve`, {
                            method: "POST",
                            body: JSON.stringify({ status: "REJECTED" }),
                          });
                        }, "Request rejected.")
                      }
                    >
                      Reject
                    </button>
                  </td>
                </tr>
              ))}
              {!requests.length ? (
                <tr>
                  <td colSpan={4}>No college requests.</td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      ) : null}

      {section === "questions" ? (
        <>
          <form
            className="admin-card admin-cyber-form"
            onSubmit={(e) => {
              e.preventDefault();
              const options = newQuestion.options
                .split("\n")
                .map((x) => x.trim())
                .filter(Boolean);
              void run(async () => {
                await api("/api/admin/cybersync/questions", {
                  method: "POST",
                  body: JSON.stringify({
                    category: newQuestion.category,
                    difficulty: newQuestion.difficulty,
                    prompt: newQuestion.prompt,
                    options,
                    correctIndex: Number(newQuestion.correctIndex) || 0,
                    marks: Number(newQuestion.marks) || 1,
                  }),
                });
                setNewQuestion({
                  category: "Cybersecurity Fundamentals",
                  difficulty: "Beginner",
                  prompt: "",
                  options: "Option A\nOption B\nOption C\nOption D",
                  correctIndex: "0",
                  marks: "1",
                });
              }, "Question added.");
            }}
          >
            <p className="script-label">Add exam question</p>
            <input
              required
              placeholder="Prompt"
              value={newQuestion.prompt}
              onChange={(e) => setNewQuestion({ ...newQuestion, prompt: e.target.value })}
            />
            <textarea
              required
              rows={4}
              placeholder="One option per line"
              value={newQuestion.options}
              onChange={(e) => setNewQuestion({ ...newQuestion, options: e.target.value })}
            />
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(140px,1fr))", gap: 8 }}>
              <input
                value={newQuestion.category}
                onChange={(e) => setNewQuestion({ ...newQuestion, category: e.target.value })}
                placeholder="Category"
              />
              <input
                value={newQuestion.difficulty}
                onChange={(e) => setNewQuestion({ ...newQuestion, difficulty: e.target.value })}
                placeholder="Difficulty"
              />
              <input
                value={newQuestion.correctIndex}
                onChange={(e) => setNewQuestion({ ...newQuestion, correctIndex: e.target.value })}
                placeholder="Correct index (0-based)"
              />
              <input
                value={newQuestion.marks}
                onChange={(e) => setNewQuestion({ ...newQuestion, marks: e.target.value })}
                placeholder="Marks"
              />
            </div>
            <button className="button button-orange" type="submit" disabled={busy}>
              Add question
            </button>
          </form>
          <input
            value={questionQ}
            onChange={(e) => setQuestionQ(e.target.value)}
            placeholder="Search questions…"
            style={{ marginBottom: 12, width: "100%", maxWidth: 420 }}
          />
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Question</th>
                  <th>Meta</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {questions.map((q) => (
                  <tr key={q.id}>
                    <td>
                      <strong>{q.prompt.slice(0, 120)}{q.prompt.length > 120 ? "…" : ""}</strong>
                    </td>
                    <td>
                      {q.category} · {q.difficulty} · {q.optionsCount} opts · {q.marks} mark
                      <div>{q.examMonth}</div>
                    </td>
                    <td>{q.status}</td>
                    <td style={{ display: "flex", gap: 6 }}>
                      <button
                        type="button"
                        className="button button-dark"
                        disabled={busy || q.status === "active"}
                        onClick={() =>
                          void run(async () => {
                            await api(`/api/admin/cybersync/questions/${encodeURIComponent(q.id)}/status`, {
                              method: "POST",
                              body: JSON.stringify({ status: "active" }),
                            });
                          }, "Question activated.")
                        }
                      >
                        Activate
                      </button>
                      <button
                        type="button"
                        className="button button-dark"
                        disabled={busy || q.status === "retired"}
                        onClick={() =>
                          void run(async () => {
                            await api(`/api/admin/cybersync/questions/${encodeURIComponent(q.id)}/status`, {
                              method: "POST",
                              body: JSON.stringify({ status: "retired" }),
                            });
                          }, "Question retired.")
                        }
                      >
                        Retire
                      </button>
                    </td>
                  </tr>
                ))}
                {!questions.length ? (
                  <tr>
                    <td colSpan={4}>No questions yet.</td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </>
      ) : null}

      {section === "launch" ? (
        <div className="admin-cyber-launch">
          <div className="admin-card admin-cyber-form">
            <p className="script-label">Cycle status / launch</p>
            <p>
              Current: <strong>{overview?.cycle?.label || "—"}</strong> ·{" "}
              {String(overview?.cycle?.status || "").replace(/_/g, " ")}
            </p>
            <select value={statusOverride} onChange={(e) => setStatusOverride(e.target.value)}>
              {CYCLE_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <button
                type="button"
                className="button button-orange"
                disabled={busy}
                onClick={() =>
                  void run(async () => {
                    await api("/api/admin/cybersync/cycles", {
                      method: "POST",
                      body: JSON.stringify({
                        cycleId: overview?.cycle?.id,
                        year: Number(cycleForm.year),
                        month: Number(cycleForm.month),
                        statusOverride,
                      }),
                    });
                  }, "Cycle status updated.")
                }
              >
                Update cycle status
              </button>
              <button
                type="button"
                className="button button-dark"
                disabled={busy}
                onClick={() =>
                  void run(async () => {
                    await api("/api/admin/cybersync/leaderboards/publish", {
                      method: "POST",
                      body: JSON.stringify({}),
                    });
                  }, "Leaderboard published from real results.")
                }
              >
                Publish leaderboard
              </button>
            </div>
          </div>

          <div className="admin-card admin-cyber-form">
            <p className="script-label">Cohort month &amp; dates (home card)</p>
            <p style={{ margin: 0, opacity: 0.8 }}>
              These drive the Upcoming cohort card on cyber.syncpedia.in — update every month.
            </p>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: 10 }}>
              <label>
                Year
                <input
                  type="number"
                  min={2024}
                  max={2100}
                  value={cycleForm.year}
                  onChange={(e) => setCycleForm({ ...cycleForm, year: e.target.value })}
                />
              </label>
              <label>
                Month
                <input
                  type="number"
                  min={1}
                  max={12}
                  value={cycleForm.month}
                  onChange={(e) => setCycleForm({ ...cycleForm, month: e.target.value })}
                />
              </label>
              <label>
                Public label
                <input
                  value={cycleForm.label}
                  onChange={(e) => setCycleForm({ ...cycleForm, label: e.target.value })}
                  placeholder="August 2026"
                />
              </label>
              <label>
                Duration label
                <input
                  value={cycleForm.durationLabel}
                  onChange={(e) => setCycleForm({ ...cycleForm, durationLabel: e.target.value })}
                  placeholder="14 weeks"
                />
              </label>
              <label>
                Poster title
                <input
                  value={cycleForm.cohortBannerTitle}
                  onChange={(e) => setCycleForm({ ...cycleForm, cohortBannerTitle: e.target.value })}
                  placeholder="COHORT 1"
                />
              </label>
              <label>
                Poster code
                <input
                  value={cycleForm.cohortBannerCode}
                  onChange={(e) => setCycleForm({ ...cycleForm, cohortBannerCode: e.target.value })}
                  placeholder="COHORT 1.1"
                />
              </label>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 10 }}>
              {(
                [
                  ["registrationEndsAt", "Registration end (poster)"],
                  ["cohortApplyStartsAt", "Applications open"],
                  ["cohortStartsAt", "Cohort starts"],
                  ["capstoneAt", "Capstone"],
                  ["internshipAt", "Internship selection"],
                  ["registrationStartsAt", "Registration starts"],
                  ["examStartsAt", "Exam starts"],
                  ["examEndsAt", "Exam ends"],
                  ["resultsAt", "Results"],
                  ["leaderboardAt", "Leaderboard"],
                ] as const
              ).map(([key, label]) => (
                <label key={key}>
                  {label}
                  <input
                    type="date"
                    value={cycleForm[key]}
                    onChange={(e) => setCycleForm({ ...cycleForm, [key]: e.target.value })}
                  />
                </label>
              ))}
            </div>
            <button
              type="button"
              className="button button-orange"
              disabled={busy}
              onClick={() =>
                void run(async () => {
                  await api("/api/admin/cybersync/cycles", {
                    method: "POST",
                    body: JSON.stringify({
                      cycleId: overview?.cycle?.id,
                      year: Number(cycleForm.year),
                      month: Number(cycleForm.month),
                      label: cycleForm.label.trim(),
                      durationLabel: cycleForm.durationLabel.trim() || "14 weeks",
                      cohortBannerTitle: cycleForm.cohortBannerTitle.trim() || "COHORT 1",
                      cohortBannerCode: cycleForm.cohortBannerCode.trim() || "COHORT 1.1",
                      statusOverride,
                      registrationEndsAt: fromDateInput(cycleForm.registrationEndsAt),
                      registrationStartsAt: fromDateInput(cycleForm.registrationStartsAt),
                      examStartsAt: fromDateInput(cycleForm.examStartsAt),
                      examEndsAt: fromDateInput(cycleForm.examEndsAt),
                      resultsAt: fromDateInput(cycleForm.resultsAt),
                      leaderboardAt: fromDateInput(cycleForm.leaderboardAt),
                      cohortApplyStartsAt: fromDateInput(cycleForm.cohortApplyStartsAt),
                      cohortStartsAt: fromDateInput(cycleForm.cohortStartsAt),
                      capstoneAt: fromDateInput(cycleForm.capstoneAt),
                      internshipAt: fromDateInput(cycleForm.internshipAt),
                      published: true,
                    }),
                  });
                }, "Cohort month & dates saved. Home page will show the new schedule.")
              }
            >
              Save cohort dates
            </button>
          </div>

          <div className="admin-card admin-cyber-form">
            <p className="script-label">Campus code</p>
            <select value={campusCollegeId} onChange={(e) => setCampusCollegeId(e.target.value)}>
              <option value="">Select college…</option>
              {collegeOptions.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
            <button
              type="button"
              className="button button-orange"
              disabled={busy || !campusCollegeId}
              onClick={() =>
                void run(async () => {
                  await api("/api/admin/cybersync/campus-codes", {
                    method: "POST",
                    body: JSON.stringify({ collegeId: campusCollegeId }),
                  });
                }, "Campus code created.")
              }
            >
              Generate campus code
            </button>
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Code</th>
                    <th>College</th>
                    <th>Cycle</th>
                    <th>Active</th>
                  </tr>
                </thead>
                <tbody>
                  {(overview?.campusCodes || []).map((c) => (
                    <tr key={c.id}>
                      <td>
                        <strong>{c.code}</strong>
                      </td>
                      <td>{c.collegeName}</td>
                      <td>{c.cycleLabel}</td>
                      <td>{c.active ? "Yes" : "No"}</td>
                    </tr>
                  ))}
                  {!overview?.campusCodes?.length ? (
                    <tr>
                      <td colSpan={4}>No campus codes yet.</td>
                    </tr>
                  ) : null}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : null}

      {section === "content" ? (
        <form
          className="admin-cyber-content-workspace"
          onSubmit={(e) => {
            e.preventDefault();
            void run(async () => {
              await api("/api/admin/cybersync/content", {
                method: "POST",
                body: JSON.stringify(siteContent),
              });
            }, "Saved — cyber.syncpedia.in updated");
          }}
        >
          <p className="admin-inline-note">
            Every month updates automatically from Launch / cycle: month name, cohort code, registration dates,
            scrolling bar (if left empty), home scholarship points, exam results month, leaderboard,
            colleges board, challenge/apply cycle labels, and open/past exams.
            <br />
            Edit below only the fixed marketing text (scholarship lines, training paragraph, features, button
            labels). Those stay until you change them — they are not month-locked.
          </p>

          <div className="admin-cyber-page-picker">
            <label className="admin-cyber-page-select">
              Page to edit
              <select
                value={contentPage}
                onChange={(e) => setContentPage(e.target.value as ContentPage)}
                aria-label="Select page to edit"
              >
                {CONTENT_PAGES.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </select>
            </label>
            <div className="admin-cyber-nav admin-cyber-page-tabs" role="tablist" aria-label="Page to edit">
              {CONTENT_PAGES.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  role="tab"
                  aria-selected={contentPage === p.id}
                  className={`admin-cyber-nav-btn${contentPage === p.id ? " is-active" : ""}`}
                  onClick={() => setContentPage(p.id)}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <div className="admin-cyber-content-split">
            <div className="admin-cyber-content-editor">
              <div className="admin-cyber-content-fields">
              {contentPage === "home" ? (
                <fieldset className="admin-card admin-cyber-form">
                  <legend className="admin-cyber-fieldset-title">Home page fields</legend>
                  <label>
                    Kicker
                    <input
                      value={siteContent.heroKicker}
                      onChange={(e) => setSiteContent({ ...siteContent, heroKicker: e.target.value })}
                    />
                  </label>
                  <label>
                    Title line 1 (black)
                    <input
                      value={siteContent.heroTitleLine1}
                      onChange={(e) => setSiteContent({ ...siteContent, heroTitleLine1: e.target.value })}
                    />
                  </label>
                  <label>
                    Title highlight (yellow)
                    <input
                      value={siteContent.heroTitleEm}
                      onChange={(e) => setSiteContent({ ...siteContent, heroTitleEm: e.target.value })}
                    />
                  </label>
                  <label>
                    About this application (2–3 lines)
                    <textarea
                      rows={4}
                      value={siteContent.heroLead}
                      onChange={(e) => setSiteContent({ ...siteContent, heroLead: e.target.value })}
                    />
                  </label>
                  <label>
                    Second heading (above the 3 points)
                    <input
                      value={siteContent.heroPointsHeading}
                      onChange={(e) => setSiteContent({ ...siteContent, heroPointsHeading: e.target.value })}
                    />
                  </label>
                  <label>
                    Support points (main line, then :: detail lines — 2 details under each main)
                    <textarea
                      rows={10}
                      value={siteContent.heroSupportExtra}
                      onChange={(e) => setSiteContent({ ...siteContent, heroSupportExtra: e.target.value })}
                      placeholder={
                        ":: detail for month cohort\n:: second detail\n1–3 · 100% scholarship…\n:: detail\n:: detail"
                      }
                    />
                  </label>
                  <label>
                    Training paragraph (not a bullet — shows under the points)
                    <textarea
                      rows={4}
                      value={siteContent.heroTrainingNote}
                      onChange={(e) => setSiteContent({ ...siteContent, heroTrainingNote: e.target.value })}
                    />
                  </label>
                  <label>
                    Leaderboard button
                    <input
                      value={siteContent.ctaLeaderboard}
                      onChange={(e) => setSiteContent({ ...siteContent, ctaLeaderboard: e.target.value })}
                    />
                  </label>
                  <label>
                    Apply button
                    <input
                      value={siteContent.ctaApply}
                      onChange={(e) => setSiteContent({ ...siteContent, ctaApply: e.target.value })}
                    />
                  </label>
                  <label>
                    Trust line
                    <input
                      value={siteContent.trustLine}
                      onChange={(e) => setSiteContent({ ...siteContent, trustLine: e.target.value })}
                    />
                  </label>
                  <label>
                    Results card label
                    <input
                      value={siteContent.resultsCardLabel}
                      onChange={(e) => setSiteContent({ ...siteContent, resultsCardLabel: e.target.value })}
                    />
                  </label>
                  <label>
                    Results waiting text
                    <textarea
                      rows={2}
                      value={siteContent.resultsWaitingText}
                      onChange={(e) => setSiteContent({ ...siteContent, resultsWaitingText: e.target.value })}
                    />
                  </label>
                  <label>
                    Partner heading
                    <input
                      value={siteContent.partnerHeading}
                      onChange={(e) => setSiteContent({ ...siteContent, partnerHeading: e.target.value })}
                    />
                  </label>
                  <label>
                    Partner button
                    <input
                      value={siteContent.partnerCta}
                      onChange={(e) => setSiteContent({ ...siteContent, partnerCta: e.target.value })}
                    />
                  </label>
                </fieldset>
              ) : null}

              {contentPage === "poster" ? (
                <fieldset className="admin-card admin-cyber-form">
                  <legend className="admin-cyber-fieldset-title">Poster fields</legend>
                  <label>
                    Title suffix (yellow line)
                    <input
                      value={siteContent.posterTitleSuffix}
                      onChange={(e) => setSiteContent({ ...siteContent, posterTitleSuffix: e.target.value })}
                    />
                  </label>
                  <label>
                    Scrolling bar text (one line per item — this is the moving Hello / cohort strip)
                    <textarea
                      rows={6}
                      value={siteContent.posterTicker}
                      onChange={(e) => setSiteContent({ ...siteContent, posterTicker: e.target.value })}
                      placeholder={"Hello · Welcome to CyberSync\nUpcoming cohort · August 2026\nDuration · 14 weeks"}
                    />
                  </label>
                  <label>
                    Demo line
                    <input
                      value={siteContent.posterDemoLabel}
                      onChange={(e) => setSiteContent({ ...siteContent, posterDemoLabel: e.target.value })}
                    />
                  </label>
                  <label>
                    Register label
                    <input
                      value={siteContent.posterRegisterLabel}
                      onChange={(e) => setSiteContent({ ...siteContent, posterRegisterLabel: e.target.value })}
                    />
                  </label>
                  <label>
                    Apply button
                    <input
                      value={siteContent.posterApplyCta}
                      onChange={(e) => setSiteContent({ ...siteContent, posterApplyCta: e.target.value })}
                    />
                  </label>
                  <label>
                    Site URL text
                    <input
                      value={siteContent.posterSiteUrl}
                      onChange={(e) => setSiteContent({ ...siteContent, posterSiteUrl: e.target.value })}
                    />
                  </label>
                  <label>
                    Feature 1
                    <input
                      value={siteContent.posterFeature1}
                      onChange={(e) => setSiteContent({ ...siteContent, posterFeature1: e.target.value })}
                    />
                  </label>
                  <label>
                    Feature 2
                    <input
                      value={siteContent.posterFeature2}
                      onChange={(e) => setSiteContent({ ...siteContent, posterFeature2: e.target.value })}
                    />
                  </label>
                  <label>
                    Feature 3
                    <input
                      value={siteContent.posterFeature3}
                      onChange={(e) => setSiteContent({ ...siteContent, posterFeature3: e.target.value })}
                    />
                  </label>
                  <label>
                    Feature 4
                    <input
                      value={siteContent.posterFeature4}
                      onChange={(e) => setSiteContent({ ...siteContent, posterFeature4: e.target.value })}
                    />
                  </label>
                </fieldset>
              ) : null}

              {contentPage === "how" ? (
                <fieldset className="admin-card admin-cyber-form">
                  <legend className="admin-cyber-fieldset-title">How it works fields</legend>
                  <label>
                    Title
                    <input
                      value={siteContent.howTitle}
                      onChange={(e) => setSiteContent({ ...siteContent, howTitle: e.target.value })}
                    />
                  </label>
                  <label>
                    Subtitle
                    <textarea
                      rows={2}
                      value={siteContent.howSubtitle}
                      onChange={(e) => setSiteContent({ ...siteContent, howSubtitle: e.target.value })}
                    />
                  </label>
                  <label>
                    Steps (one per line)
                    <textarea
                      rows={10}
                      value={siteContent.howSteps}
                      onChange={(e) => setSiteContent({ ...siteContent, howSteps: e.target.value })}
                    />
                  </label>
                  <label>
                    CTA button
                    <input
                      value={siteContent.howCta}
                      onChange={(e) => setSiteContent({ ...siteContent, howCta: e.target.value })}
                    />
                  </label>
                </fieldset>
              ) : null}

              {contentPage === "leaderboard" ? (
                <fieldset className="admin-card admin-cyber-form">
                  <legend className="admin-cyber-fieldset-title">Leaderboard fields</legend>
                  <label>
                    Kicker
                    <input
                      value={siteContent.leaderboardKicker}
                      onChange={(e) => setSiteContent({ ...siteContent, leaderboardKicker: e.target.value })}
                    />
                  </label>
                  <label>
                    Title
                    <input
                      value={siteContent.leaderboardTitle}
                      onChange={(e) => setSiteContent({ ...siteContent, leaderboardTitle: e.target.value })}
                    />
                  </label>
                  <label>
                    Intro paragraph
                    <textarea
                      rows={4}
                      value={siteContent.leaderboardIntro}
                      onChange={(e) => setSiteContent({ ...siteContent, leaderboardIntro: e.target.value })}
                    />
                  </label>
                </fieldset>
              ) : null}

              {contentPage === "colleges" ? (
                <fieldset className="admin-card admin-cyber-form">
                  <legend className="admin-cyber-fieldset-title">Colleges fields</legend>
                  <label>
                    Kicker
                    <input
                      value={siteContent.collegesKicker}
                      onChange={(e) => setSiteContent({ ...siteContent, collegesKicker: e.target.value })}
                    />
                  </label>
                  <label>
                    Title
                    <input
                      value={siteContent.collegesTitle}
                      onChange={(e) => setSiteContent({ ...siteContent, collegesTitle: e.target.value })}
                    />
                  </label>
                  <label>
                    Intro paragraph
                    <textarea
                      rows={4}
                      value={siteContent.collegesIntro}
                      onChange={(e) => setSiteContent({ ...siteContent, collegesIntro: e.target.value })}
                    />
                  </label>
                </fieldset>
              ) : null}

              {contentPage === "challenge" ? (
                <fieldset className="admin-card admin-cyber-form">
                  <legend className="admin-cyber-fieldset-title">Challenge fields</legend>
                  <label>
                    Kicker
                    <input
                      value={siteContent.challengeKicker}
                      onChange={(e) => setSiteContent({ ...siteContent, challengeKicker: e.target.value })}
                    />
                  </label>
                  <label>
                    Title
                    <input
                      value={siteContent.challengeTitle}
                      onChange={(e) => setSiteContent({ ...siteContent, challengeTitle: e.target.value })}
                    />
                  </label>
                  <label>
                    Intro paragraph
                    <textarea
                      rows={4}
                      value={siteContent.challengeIntro}
                      onChange={(e) => setSiteContent({ ...siteContent, challengeIntro: e.target.value })}
                    />
                  </label>
                </fieldset>
              ) : null}

              {contentPage === "apply" ? (
                <fieldset className="admin-card admin-cyber-form">
                  <legend className="admin-cyber-fieldset-title">Apply fields</legend>
                  <label>
                    Kicker
                    <input
                      value={siteContent.applyKicker}
                      onChange={(e) => setSiteContent({ ...siteContent, applyKicker: e.target.value })}
                    />
                  </label>
                  <label>
                    Title
                    <input
                      value={siteContent.applyTitle}
                      onChange={(e) => setSiteContent({ ...siteContent, applyTitle: e.target.value })}
                    />
                  </label>
                  <label>
                    Intro paragraph
                    <textarea
                      rows={4}
                      value={siteContent.applyIntro}
                      onChange={(e) => setSiteContent({ ...siteContent, applyIntro: e.target.value })}
                    />
                  </label>
                </fieldset>
              ) : null}
              </div>

            </div>

            <aside className="admin-cs-preview-pane" aria-label="Live preview">
              <div className="admin-cs-preview-head">
                <p className="admin-cyber-fieldset-title">Live preview</p>
                <strong>
                  {CONTENT_PAGES.find((p) => p.id === contentPage)?.label || "Page"} · not saved yet until you click
                  Save
                </strong>
              </div>
              <div className="admin-cs-preview-frame">
                <SiteContentPreview
                  page={contentPage}
                  content={siteContent}
                  cycleLabel={overview?.cycle?.label || "This month"}
                />
              </div>
            </aside>
          </div>

          <div className="admin-cyber-content-savebar">
            <button type="submit" className="admin-cyber-save-btn" disabled={busy}>
              {busy ? "Saving…" : "Save to main site"}
            </button>
            <button
              type="button"
              className="admin-cyber-reset-btn"
              disabled={busy}
              onClick={() => void refreshContent()}
            >
              Reset from server
            </button>
          </div>
        </form>
      ) : null}
      </div>
    </section>
  );
}
