"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import {
  HONEYPOT_TOTAL,
  honeyToast,
  sliceFakeStudents,
  type FakeStudent,
} from "@/lib/honeypot-fake-data";

const PAGE = 40;

async function ping(action: string, extra?: Record<string, unknown>) {
  try {
    await fetch("/api/honey/hit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        portal: "student",
        action,
        path: typeof window !== "undefined" ? window.location.pathname : "/honey/student",
        ...extra,
      }),
    });
  } catch {
    /* ignore */
  }
}

export function FakeStudentPortal() {
  const [authed, setAuthed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState("");
  const [otp, setOtp] = useState("");
  const [otpTries, setOtpTries] = useState(0);
  const [page, setPage] = useState(0);
  const [q, setQ] = useState("");
  const [email, setEmail] = useState("student@syncpedia.in");

  useEffect(() => {
    void ping("view_login");
  }, []);

  const rows = useMemo(() => {
    const all = sliceFakeStudents(page * PAGE, PAGE);
    if (!q.trim()) return all;
    const needle = q.toLowerCase();
    return all.filter((r) =>
      `${r.name} ${r.email} ${r.phone} ${r.course} ${r.batch}`.toLowerCase().includes(needle),
    );
  }, [page, q]);

  const flash = useCallback((msg?: string) => {
    setToast(msg || honeyToast());
    window.setTimeout(() => setToast(""), 2800);
  }, []);

  async function requestOtp(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    void ping("otp_request", { email });
    await new Promise((r) => setTimeout(r, 1100));
    setBusy(false);
    flash("OTP sent to +91 98XXX-XX042 (not really)");
  }

  async function verifyOtp(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    void ping("otp_verify", { otp, tries: otpTries + 1 });
    await new Promise((r) => setTimeout(r, 900));
    setBusy(false);
    const next = otpTries + 1;
    setOtpTries(next);
    // Cute: any 6 digits eventually "works" after 2 fails, or code 424242
    if (otp === "424242" || (otp.length === 6 && next >= 2)) {
      setAuthed(true);
      flash("Campus pass unlocked · demo lane");
      void ping("login_ok");
      return;
    }
    flash(
      next === 1
        ? "Almost — try 424242 (hint painted on the wall)"
        : "Wrong OTP. The correct one is hiding in plain sight.",
    );
  }

  function pokeCertificate(row: FakeStudent) {
    void ping("cert_download", { id: row.id });
    flash(`Certificate for ${row.name} generating… forever`);
  }

  if (!authed) {
    return (
      <div className="honey-shell honey-student">
        <div className="honey-card">
          <p className="honey-eyebrow">students.syncpedia.in · learner gate</p>
          <h1>Student portal</h1>
          <p className="honey-sub">Sign in to view courses, fees, and certificates.</p>
          <form className="honey-form" onSubmit={requestOtp}>
            <label>
              Email
              <input
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="username"
                name="honey_student_email"
              />
            </label>
            <button className="button button-orange" type="submit" disabled={busy}>
              {busy ? "Sending OTP…" : "Send OTP"}
            </button>
          </form>
          <form className="honey-form" onSubmit={verifyOtp}>
            <label>
              6-digit OTP
              <input
                inputMode="numeric"
                maxLength={6}
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                placeholder="••••••"
                name="honey_otp"
              />
            </label>
            <label className="honey-trap" aria-hidden="true">
              Referral code
              <input name="ref_code_bot" tabIndex={-1} autoComplete="off" />
            </label>
            <button className="button button-dark" type="submit" disabled={busy || otp.length < 4}>
              {busy ? "Checking…" : "Enter campus"}
            </button>
          </form>
          {toast ? <p className="honey-toast">{toast}</p> : null}
          <p className="honey-fine">Hint wall art: 42 twice · sandbox build</p>
        </div>
      </div>
    );
  }

  return (
    <div className="honey-shell honey-student honey-dash">
      <header className="honey-top">
        <div>
          <p className="honey-eyebrow">Learner directory · {HONEYPOT_TOTAL.toLocaleString("en-IN")}</p>
          <h1>My Syncpedia</h1>
        </div>
        <button
          type="button"
          className="button"
          onClick={() => {
            setAuthed(false);
            setOtp("");
            setOtpTries(0);
            void ping("logout");
          }}
        >
          Log out
        </button>
      </header>

      <div className="honey-stats">
        <div><strong>{HONEYPOT_TOTAL.toLocaleString("en-IN")}</strong><span>Learners</span></div>
        <div><strong>128</strong><span>Live classes</span></div>
        <div><strong>₹0</strong><span>Your fee due (demo)</span></div>
        <div><strong>A+</strong><span>Placement vibe</span></div>
      </div>

      <div className="honey-filters">
        <input
          type="search"
          placeholder="Search learners…"
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setPage(0);
          }}
        />
        <button
          type="button"
          className="button button-orange"
          onClick={() => {
            flash("Internship matched · (paper tiger)");
            void ping("apply_job");
          }}
        >
          Apply for Job
        </button>
      </div>

      <div className="honey-table-wrap">
        <table className="honey-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Student</th>
              <th>Course</th>
              <th>Progress</th>
              <th>Batch</th>
              <th>Fee due</th>
              <th>City</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td><code>{r.id}</code></td>
                <td>
                  <strong>{r.name}</strong>
                  <small>{r.email}</small>
                </td>
                <td>{r.course}</td>
                <td>
                  <div className="honey-bar" aria-label={`${r.progress}%`}>
                    <span style={{ width: `${r.progress}%` }} />
                  </div>
                  {r.progress}%
                </td>
                <td>{r.batch}</td>
                <td>{r.feeDue}</td>
                <td>{r.city}</td>
                <td>
                  <button type="button" className="honey-link" onClick={() => pokeCertificate(r)}>
                    Certificate
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="honey-pager">
        <button type="button" className="button" disabled={page <= 0} onClick={() => setPage((p) => Math.max(0, p - 1))}>
          Prev
        </button>
        <span>
          Page {page + 1} / {Math.ceil(HONEYPOT_TOTAL / PAGE)}
        </span>
        <button
          type="button"
          className="button"
          disabled={(page + 1) * PAGE >= HONEYPOT_TOTAL}
          onClick={() => {
            setPage((p) => p + 1);
            void ping("page", { page: page + 2 });
          }}
        >
          Next
        </button>
      </div>
      {toast ? <p className="honey-toast honey-toast-fixed">{toast}</p> : null}
    </div>
  );
}
