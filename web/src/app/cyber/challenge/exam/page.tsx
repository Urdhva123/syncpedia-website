"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { csFetch, getCsToken, useCyberBase } from "@/lib/cybersync/client";
import { cyberHref } from "@/lib/cybersync/paths";

type Q = {
  id: string;
  prompt: string;
  options: string[];
  answer: number | null;
  marked: boolean;
  category: string;
};

type Attempt = {
  attemptId: string;
  endsAt: string;
  questions: Q[];
  status: string;
};

type Result = {
  score: number;
  maxScore: number;
  percentile: number;
  individualRank: number | null;
  collegeRank: number | null;
  rankInCollege: number | null;
  scholarship: string;
  status: string;
};

export default function ExamPage() {
  const base = useCyberBase();
  const h = (p: string) => cyberHref(p, base);
  const [attempt, setAttempt] = useState<Attempt | null>(null);
  const [idx, setIdx] = useState(0);
  const [left, setLeft] = useState(0);
  const [error, setError] = useState("");
  const [confirm, setConfirm] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const [busy, setBusy] = useState(false);

  const start = useCallback(async () => {
    setBusy(true);
    setError("");
    try {
      if (!getCsToken()) {
        window.location.href = cyberHref("/challenge", base);
        return;
      }
      const data = await csFetch<Attempt & { ok: boolean }>("/api/cybersync/exams/current/start", {
        method: "POST",
        body: "{}",
      });
      setAttempt(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not start exam.");
    } finally {
      setBusy(false);
    }
  }, [base]);

  useEffect(() => {
    void start();
  }, [start]);

  useEffect(() => {
    if (!attempt?.endsAt) return;
    const tick = () => {
      const ms = new Date(attempt.endsAt).getTime() - Date.now();
      setLeft(Math.max(0, Math.floor(ms / 1000)));
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [attempt?.endsAt]);

  const q = attempt?.questions[idx];

  const answered = useMemo(() => {
    const set = new Set<string>();
    attempt?.questions.forEach((item) => {
      if (item.answer != null) set.add(item.id);
    });
    return set;
  }, [attempt]);

  async function persist(next: Attempt) {
    setAttempt(next);
    const answers: Record<string, number> = {};
    const marked: string[] = [];
    next.questions.forEach((item) => {
      if (item.answer != null) answers[item.id] = item.answer;
      if (item.marked) marked.push(item.id);
    });
    try {
      await csFetch("/api/cybersync/exams/current/progress", {
        method: "POST",
        body: JSON.stringify({ answers, marked }),
      });
    } catch {
      /* best effort */
    }
  }

  async function submit() {
    setBusy(true);
    try {
      const data = await csFetch<{ result: Result }>("/api/cybersync/exams/current/submit", {
        method: "POST",
        body: "{}",
      });
      setResult(data.result);
      setConfirm(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Submit failed.");
    } finally {
      setBusy(false);
    }
  }

  if (result) {
    return (
      <section className="cs-section">
        <div className="cs-shell">
          <h2>Challenge submitted</h2>
          <div className="cs-grid-3">
            <article className="cs-card">
              <h3>Score</h3>
              <p>
                <strong style={{ fontSize: "1.6rem", color: "var(--cs-ink)" }}>
                  {result.score}/{result.maxScore}
                </strong>
              </p>
            </article>
            <article className="cs-card">
              <h3>Percentile</h3>
              <p>
                <strong style={{ fontSize: "1.6rem", color: "var(--cs-ink)" }}>{result.percentile}</strong>
              </p>
            </article>
            <article className="cs-card">
              <h3>Scholarship</h3>
              <p>
                <strong style={{ fontSize: "1.6rem", color: "var(--cs-ink)" }}>
                  {result.scholarship ? `${result.scholarship}` : "—"}
                </strong>
              </p>
            </article>
          </div>
          <p className="cs-sub">
            Individual rank: {result.individualRank ?? "pending publish"} · College rank:{" "}
            {result.collegeRank ?? "pending"} · In college: {result.rankInCollege ?? "—"}
          </p>
          <div className="cs-hero-ctas">
            <Link className="cs-btn cs-btn-primary" href={h("/leaderboard")}>
              View leaderboard
            </Link>
            <Link className="cs-btn cs-btn-ghost" href={h("/dashboard")}>
              My dashboard
            </Link>
          </div>
        </div>
      </section>
    );
  }

  if (!attempt) {
    return (
      <section className="cs-section">
        <div className="cs-shell">
          <h2>Exam</h2>
          {error ? <p>{error}</p> : <p>{busy ? "Starting…" : "Preparing attempt…"}</p>}
          <Link href={h("/challenge")}>Back to registration</Link>
        </div>
      </section>
    );
  }

  const mm = String(Math.floor(left / 60)).padStart(2, "0");
  const ss = String(left % 60).padStart(2, "0");

  return (
    <section className="cs-section">
      <div className="cs-shell">
        <div style={{ display: "flex", justifyContent: "space-between", gap: 12, marginBottom: 12 }}>
          <div>
            <p className="cs-kicker">CyberSync</p>
            <strong>Monthly cybersecurity challenge</strong>
          </div>
          <div className="cs-status-card" style={{ padding: "10px 14px" }}>
            <p>Time left</p>
            <strong>
              {mm}:{ss}
            </strong>
          </div>
        </div>
        <div className="cs-exam">
          <div className="cs-exam-main">
            <p className="cs-kicker">
              Question {idx + 1} / {attempt.questions.length} · {q?.category}
            </p>
            <h2>{q?.prompt}</h2>
            <div className="cs-options">
              {q?.options.map((opt, oi) => (
                <label key={oi} className={q.answer === oi ? "is-on" : ""}>
                  <input
                    type="radio"
                    name={q.id}
                    checked={q.answer === oi}
                    onChange={() => {
                      const next = {
                        ...attempt,
                        questions: attempt.questions.map((item, i) =>
                          i === idx ? { ...item, answer: oi } : item,
                        ),
                      };
                      void persist(next);
                    }}
                  />
                  <span>{opt}</span>
                </label>
              ))}
            </div>
            <div className="cs-hero-ctas">
              <button
                type="button"
                className="cs-btn cs-btn-ghost"
                disabled={idx === 0}
                onClick={() => setIdx((v) => Math.max(0, v - 1))}
              >
                Previous
              </button>
              <button
                type="button"
                className="cs-btn cs-btn-ghost"
                onClick={() => {
                  const next = {
                    ...attempt,
                    questions: attempt.questions.map((item, i) =>
                      i === idx ? { ...item, marked: !item.marked } : item,
                    ),
                  };
                  void persist(next);
                }}
              >
                {q?.marked ? "Unmark" : "Mark for review"}
              </button>
              <button
                type="button"
                className="cs-btn cs-btn-ghost"
                disabled={idx >= attempt.questions.length - 1}
                onClick={() => setIdx((v) => Math.min(attempt.questions.length - 1, v + 1))}
              >
                Next
              </button>
              <button type="button" className="cs-btn cs-btn-orange" onClick={() => setConfirm(true)}>
                Submit
              </button>
            </div>
            {error ? <p>{error}</p> : null}
          </div>
          <aside className="cs-card">
            <h3>Navigator</h3>
            <div className="cs-exam-nav" style={{ marginTop: 10 }}>
              {attempt.questions.map((item, i) => (
                <button
                  key={item.id}
                  type="button"
                  className={`${i === idx ? "is-current" : ""} ${answered.has(item.id) ? "is-answered" : ""} ${item.marked ? "is-marked" : ""}`}
                  onClick={() => setIdx(i)}
                >
                  {i + 1}
                </button>
              ))}
            </div>
            <p className="cs-sub" style={{ marginTop: 12 }}>
              Green = answered · Orange = marked · Outline = current
            </p>
          </aside>
        </div>
      </div>
      {confirm ? (
        <div className="reel-modal" role="dialog" style={{ zIndex: 60 }}>
          <button type="button" className="reel-modal-backdrop" aria-label="Close" onClick={() => setConfirm(false)} />
          <div className="cs-card" style={{ position: "relative", zIndex: 1, width: "min(420px, 92vw)" }}>
            <h3>Confirm submission</h3>
            <p className="cs-sub">You cannot change answers after submit.</p>
            <div className="cs-hero-ctas">
              <button type="button" className="cs-btn cs-btn-ghost" onClick={() => setConfirm(false)}>
                Back
              </button>
              <button type="button" className="cs-btn cs-btn-orange" disabled={busy} onClick={() => void submit()}>
                {busy ? "Submitting…" : "Submit challenge"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}
