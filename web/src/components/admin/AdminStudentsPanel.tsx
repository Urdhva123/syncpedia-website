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
}: {
  value: number | string;
  label: string;
  accent?: "orange" | "green" | "ink" | "blue";
}) {
  return (
    <div className={`admin-stat admin-stat--${accent}`}>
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
  const q = query.trim().toLowerCase();
  const filtered = students.filter((s) => {
    if (!q) return true;
    const hay = `${s.name} ${s.email} ${s.phone} ${s.college} ${s.degree} ${s.studentId}`.toLowerCase();
    return hay.includes(q);
  });
  const complete = students.filter((s) => s.complete).length;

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
          <p>Profiles, colleges, and resumes on file — open any resume securely.</p>
        </div>
      </div>
      <div className="admin-stats">
        <StatCard value={students.length} label="Students" accent="orange" />
        <StatCard value={complete} label="Profiles complete" accent="green" />
        <StatCard value={students.length - complete} label="Incomplete" accent="ink" />
        <StatCard
          value={students.filter((s) => s.resumeName).length}
          label="Resumes on file"
          accent="blue"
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
      <div className="admin-table-wrap">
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
                    {s.college || "—"}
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
