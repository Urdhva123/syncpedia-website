"use client";

import { useMemo, useState } from "react";

export type AdminRoadmapOverview = {
  summary: {
    enrollments: number;
    uniqueStudents: number;
    progressCompletionPct: number;
    mockAttempts: number;
    tracks: number;
  };
  students: {
    email: string;
    trackId: string;
    trackTitle: string;
    selfLevel: string;
    selectedAt: string;
    tasksDone: number;
    tasksTotal: number;
    progressPct: number;
    lastMockScore: number | null;
    lastMockPassed: boolean | null;
    lastMockLevelId: string | null;
    lastMockAt: string | null;
  }[];
  recentMocks: {
    id: string;
    email: string;
    trackId: string;
    trackTitle: string;
    levelId: string;
    score: number;
    passed: boolean;
    createdAt: string;
  }[];
  catalog: {
    id: string;
    title: string;
    tagline: string;
    levels: {
      id: string;
      title: string;
      designations: { title: string; packageInr: string; years?: string }[];
      videos: { id: string; title: string; youtubeId: string; minutes?: number }[];
      mockTest: { id: string; title: string; passScore: number; questionCount: number };
    }[];
  }[];
};

function StatCard({
  value,
  label,
  accent = "orange",
  onClick,
}: {
  value: number | string;
  label: string;
  accent?: "orange" | "green" | "ink" | "blue";
  onClick?: () => void;
}) {
  const className = `admin-stat admin-stat--${accent}` + (onClick ? " is-clickable" : "");
  if (onClick) {
    return (
      <button type="button" className={className} onClick={onClick} title="Show related records">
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

function fmtWhen(iso: string | null | undefined) {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleString();
  } catch {
    return iso;
  }
}

export function AdminRoadmapPanel({
  data,
  loading,
  query,
  onQuery,
}: {
  data: AdminRoadmapOverview | null;
  loading?: boolean;
  query: string;
  onQuery: (q: string) => void;
}) {
  const [selectedEmail, setSelectedEmail] = useState<string | null>(null);
  const [showCatalog, setShowCatalog] = useState(false);

  const students = data?.students || [];
  const q = query.trim().toLowerCase();
  const filtered = useMemo(
    () =>
      students.filter((s) => {
        if (!q) return true;
        return `${s.email} ${s.trackTitle} ${s.selfLevel}`.toLowerCase().includes(q);
      }),
    [students, q],
  );

  const detail = selectedEmail
    ? students.filter((s) => s.email === selectedEmail)
    : [];
  const detailMocks = selectedEmail
    ? (data?.recentMocks || []).filter((m) => m.email === selectedEmail)
    : [];

  return (
    <section className="app-panel is-active">
      <div className="admin-stats">
        <StatCard
          value={data?.summary.enrollments ?? "—"}
          label="Enrollments"
          accent="orange"
          onClick={() => document.getElementById("roadmap-students")?.scrollIntoView({ behavior: "smooth", block: "start" })}
        />
        <StatCard
          value={data?.summary.uniqueStudents ?? "—"}
          label="Students on roadmap"
          accent="green"
          onClick={() => document.getElementById("roadmap-students")?.scrollIntoView({ behavior: "smooth", block: "start" })}
        />
        <StatCard
          value={data ? `${data.summary.progressCompletionPct}%` : "—"}
          label="Tasks completed"
          accent="ink"
          onClick={() => document.getElementById("roadmap-students")?.scrollIntoView({ behavior: "smooth", block: "start" })}
        />
        <StatCard
          value={data?.summary.mockAttempts ?? "—"}
          label="Mock attempts"
          accent="blue"
          onClick={() => document.getElementById("roadmap-mocks")?.scrollIntoView({ behavior: "smooth", block: "start" })}
        />
      </div>

      <div className="admin-filters">
        <input
          type="search"
          placeholder="Search student, track…"
          value={query}
          onChange={(e) => onQuery(e.target.value)}
        />
        <button type="button" className="button button-dark" onClick={() => setShowCatalog((v) => !v)}>
          {showCatalog ? "Hide catalog" : "Show catalog"}
        </button>
      </div>

      {loading && !data ? <p className="admin-empty">Loading roadmap overview…</p> : null}

      <div className="admin-table-wrap" id="roadmap-students">
        {filtered.length ? (
          <table className="admin-table">
            <thead>
              <tr>
                <th>Student</th>
                <th>Track</th>
                <th>Self-level</th>
                <th>Progress</th>
                <th>Last mock</th>
                <th>Selected</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((s) => (
                <tr
                  key={`${s.email}-${s.trackId}`}
                  className={selectedEmail === s.email ? "is-selected" : undefined}
                  onClick={() => setSelectedEmail(s.email)}
                >
                  <td>{s.email}</td>
                  <td>{s.trackTitle}</td>
                  <td>{s.selfLevel}</td>
                  <td>
                    {s.progressPct}% ({s.tasksDone}/{s.tasksTotal || "—"})
                  </td>
                  <td>
                    {s.lastMockScore != null ? (
                      <span className={s.lastMockPassed ? "tag green" : "tag"}>
                        {s.lastMockScore}%
                      </span>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td>{fmtWhen(s.selectedAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="admin-empty">{data ? "No roadmap enrollments yet." : null}</p>
        )}
      </div>

      {selectedEmail ? (
        <div className="admin-detail-drawer">
          <div className="admin-detail-head">
            <h3>{selectedEmail}</h3>
            <button type="button" className="button" onClick={() => setSelectedEmail(null)}>
              Close
            </button>
          </div>
          <ul className="admin-detail-list">
            {detail.map((s) => (
              <li key={`${s.email}-${s.trackId}`}>
                <strong>{s.trackTitle}</strong> · {s.selfLevel} · progress {s.progressPct}%
                {s.lastMockScore != null ? ` · last mock ${s.lastMockScore}%` : ""}
              </li>
            ))}
          </ul>
          {detailMocks.length ? (
            <>
              <h4>Recent mocks</h4>
              <ul className="admin-detail-list">
                {detailMocks.map((m) => (
                  <li key={m.id}>
                    {m.trackTitle} / {m.levelId}: {m.score}% {m.passed ? "(pass)" : "(retry)"} ·{" "}
                    {fmtWhen(m.createdAt)}
                  </li>
                ))}
              </ul>
            </>
          ) : null}
        </div>
      ) : null}

      {data?.recentMocks?.length ? (
        <div className="admin-subpanel" id="roadmap-mocks">
          <h3>Recent mock attempts</h3>
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Track</th>
                  <th>Level</th>
                  <th>Score</th>
                  <th>When</th>
                </tr>
              </thead>
              <tbody>
                {data.recentMocks.slice(0, 20).map((m) => (
                  <tr key={m.id}>
                    <td>{m.email}</td>
                    <td>{m.trackTitle}</td>
                    <td>{m.levelId}</td>
                    <td>
                      <span className={m.passed ? "tag green" : "tag"}>{m.score}%</span>
                    </td>
                    <td>{fmtWhen(m.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}

      {showCatalog && data?.catalog?.length ? (
        <div className="admin-subpanel">
          <h3>Roadmap catalog (read-only)</h3>
          <div className="admin-roadmap-catalog">
            {data.catalog.map((track) => (
              <article key={track.id}>
                <h4>{track.title}</h4>
                <p>{track.tagline}</p>
                <ul>
                  {track.levels.map((lvl) => (
                    <li key={lvl.id}>
                      <strong>{lvl.title}</strong>
                      <span>
                        {" "}
                        · {lvl.designations.map((d) => d.title).join(", ")} · {lvl.videos.length} videos ·{" "}
                        {lvl.mockTest.questionCount} Q mock
                      </span>
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </div>
      ) : null}
    </section>
  );
}
