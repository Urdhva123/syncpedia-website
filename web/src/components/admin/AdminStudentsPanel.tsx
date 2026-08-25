"use client";

import { useState } from "react";
import { openAdminResume } from "@/lib/admin-resume";

type StudentRow = {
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
  updatedAt?: string;
};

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
      <button type="button" className={className} onClick={onClick} aria-pressed={active} title="Show related records">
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

export function AdminStudentsPanel({
  students,
  query,
  onQuery,
  token,
}: {
  students: StudentRow[];
  query: string;
  onQuery: (q: string) => void;
  token: string;
}) {
  const [openingId, setOpeningId] = useState<string | null>(null);
  const [resumeError, setResumeError] = useState("");
  const [kpi, setKpi] = useState<"all" | "complete" | "incomplete" | "missing_college" | "resume">("all");
  const q = query.trim().toLowerCase();
  const filtered = students.filter((s) => {
    if (kpi === "complete" && !s.complete) return false;
    if (kpi === "incomplete" && s.complete) return false;
    if (kpi === "missing_college" && String(s.college || "").trim().length >= 2) return false;
    if (kpi === "resume" && !s.resumeName) return false;
    if (!q) return true;
    const hay = `${s.name} ${s.email} ${s.phone} ${s.college} ${s.degree} ${s.studentId}`.toLowerCase();
    return hay.includes(q);
  });
  const complete = students.filter((s) => s.complete).length;
  const missingCollege = students.filter((s) => String(s.college || "").trim().length < 2).length;

  async function viewResume(s: StudentRow) {
    if (!s.id || !s.resumeName) return;
    setResumeError("");
    setOpeningId(s.id);
    try {
      await openAdminResume(
        `/api/admin/students/${encodeURIComponent(s.id)}/resume`,
        token,
        s.resumeName,
      );
    } catch {
      setResumeError("Could not open that resume. Please try again.");
    } finally {
      setOpeningId(null);
    }
  }

  return (
    <section className="app-panel is-active admin-panel-pro">
      <div className="admin-panel-intro">
        <div>
          <p className="admin-kicker">Learners</p>
          <h2>Student directory</h2>
          <p>College is required on every student profile. Incomplete rows still need to fill it.</p>
        </div>
      </div>
      <div className="admin-stats">
        <StatCard
          value={students.length}
          label="Students"
          accent="orange"
          active={kpi === "all"}
          onClick={() => {
            setKpi("all");
            document.getElementById("admin-students-table")?.scrollIntoView({ behavior: "smooth", block: "start" });
          }}
        />
        <StatCard
          value={complete}
          label="Profiles complete"
          accent="green"
          active={kpi === "complete"}
          onClick={() => {
            setKpi("complete");
            document.getElementById("admin-students-table")?.scrollIntoView({ behavior: "smooth", block: "start" });
          }}
        />
        <StatCard
          value={students.length - complete}
          label="Incomplete"
          accent="ink"
          active={kpi === "incomplete"}
          onClick={() => {
            setKpi("incomplete");
            document.getElementById("admin-students-table")?.scrollIntoView({ behavior: "smooth", block: "start" });
          }}
        />
        <StatCard
          value={missingCollege}
          label="Missing college"
          accent="orange"
          active={kpi === "missing_college"}
          onClick={() => {
            setKpi("missing_college");
            document.getElementById("admin-students-table")?.scrollIntoView({ behavior: "smooth", block: "start" });
          }}
        />
        <StatCard
          value={students.filter((s) => s.resumeName).length}
          label="Resumes on file"
          accent="blue"
          active={kpi === "resume"}
          onClick={() => {
            setKpi("resume");
            document.getElementById("admin-students-table")?.scrollIntoView({ behavior: "smooth", block: "start" });
          }}
        />
      </div>
      <div className="admin-filters">
        <input
          type="search"
          placeholder="Search students…"
          value={query}
          onChange={(e) => onQuery(e.target.value)}
        />
      </div>
      {resumeError ? <p className="admin-inline-error">{resumeError}</p> : null}
      <div className="admin-table-wrap" id="admin-students-table">
        {filtered.length ? (
          <table className="admin-table">
            <thead>
              <tr>
                <th>Student</th>
                <th>College</th>
                <th>Degree</th>
                <th>Resume</th>
                <th>Status</th>
                <th>Joined</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((s) => (
                <tr key={s.email}>
                  <td>
                    <strong>{s.name || "—"}</strong>
                    <small>
                      {s.studentId ? `${s.studentId} · ` : ""}
                      {s.email}
                      <br />
                      {s.phone || "—"}
                    </small>
                  </td>
                  <td>
                    {String(s.college || "").trim() ? (
                      s.college
                    ) : (
                      <span className="admin-table-muted">Required — not filled</span>
                    )}
                    <br />
                    <small>{s.passoutYear || ""}</small>
                  </td>
                  <td>{s.degree || "—"}</td>
                  <td>
                    {s.resumeName && s.id ? (
                      <button
                        type="button"
                        className="admin-resume-btn"
                        disabled={openingId === s.id}
                        onClick={() => void viewResume(s)}
                      >
                        {openingId === s.id ? "Opening…" : "View resume"}
                      </button>
                    ) : (
                      <span className="admin-table-muted">—</span>
                    )}
                    {s.resumeName ? <small className="admin-resume-name">{s.resumeName}</small> : null}
                  </td>
                  <td>
                    <span className={`admin-pill admin-pill--${s.complete ? "green" : "neutral"}`}>
                      {s.complete ? "Complete" : "Incomplete"}
                    </span>
                  </td>
                  <td className="admin-table-muted">
                    {s.createdAt ? new Date(s.createdAt).toLocaleString() : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div className="admin-empty">
            <strong>No students yet</strong>
            <p>Student profiles appear after Google sign-in and profile completion.</p>
          </div>
        )}
      </div>
    </section>
  );
}
