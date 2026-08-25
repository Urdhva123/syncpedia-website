"use client";

import { useEffect, useMemo, useState } from "react";
import { CyberSyncCohortRail } from "@/components/cybersync-cohort-rail";

type Cycle = {
  label?: string;
  slug?: string;
};

type MonthRow = {
  slug: string;
  label: string;
  month: number;
  year: number;
  status: string;
  statusLabel?: string;
  examStartsAt?: string;
  examEndsAt?: string;
  cohortStartsAt?: string;
  durationLabel?: string;
  cohortBannerTitle?: string;
  cohortBannerCode?: string;
};

const CYBER = "https://cyber.syncpedia.in";

function apiBase() {
  const fromEnv =
    (typeof import.meta !== "undefined" && import.meta.env?.VITE_API_URL) ||
    "https://api.syncpedia.in";
  return String(fromEnv).replace(/\/$/, "");
}

function formatPosterDate(iso?: string) {
  if (!iso) return "TBA";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "TBA";
  return d
    .toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" })
    .toUpperCase();
}

function formatRange(start?: string, end?: string) {
  const a = formatPosterDate(start);
  const b = formatPosterDate(end);
  if (a === "TBA" && b === "TBA") return "TBA";
  if (a === b) return a;
  return `${a} – ${b}`;
}

function isPastExam(status: string) {
  const s = String(status || "").toUpperCase();
  return (
    s === "RESULTS_LIVE" ||
    s === "EXAM_CLOSED" ||
    s.startsWith("COHORT") ||
    s === "CAPSTONE_WEEK" ||
    s === "INTERNSHIP_SELECTION"
  );
}

function isOpenExam(m: MonthRow) {
  const now = Date.now();
  const start = m.examStartsAt ? new Date(m.examStartsAt).getTime() : NaN;
  const end = m.examEndsAt ? new Date(m.examEndsAt).getTime() : NaN;
  if (!Number.isNaN(start) && !Number.isNaN(end)) return now >= start && now <= end;
  return m.status === "EXAM_LIVE" || m.status === "REGISTRATION_OPEN";
}

/**
 * In-app CyberSync cohort page (same data + layout idea as cyber.syncpedia.in/cohort).
 */
export function CyberSyncCohortPanel() {
  const [cycle, setCycle] = useState<Cycle | null>(null);
  const [months, setMonths] = useState<MonthRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const res = await fetch(`${apiBase()}/api/cybersync/cycle`, {
          headers: { Accept: "application/json" },
          cache: "no-store",
        });
        const data = (await res.json().catch(() => ({}))) as {
          cycle?: Cycle;
          months?: MonthRow[];
        };
        if (!cancelled) {
          if (data.cycle) setCycle(data.cycle);
          if (data.months) setMonths(data.months);
        }
      } catch {
        /* empty state below */
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const openExams = useMemo(
    () =>
      months
        .filter((m) => isOpenExam(m) && !isPastExam(m.status))
        .sort((a, b) => b.year - a.year || b.month - a.month),
    [months],
  );

  const pastExams = useMemo(() => {
    const now = new Date();
    const currentMonthKey = now.getUTCFullYear() * 12 + now.getUTCMonth();
    return months
      .filter((m) => m.slug !== cycle?.slug)
      .filter((m) => {
        const monthKey = m.year * 12 + (m.month - 1);
        const closedByDate =
          Boolean(m.examEndsAt) && new Date(m.examEndsAt!).getTime() < Date.now() && !isOpenExam(m);
        const olderMonth = monthKey < currentMonthKey;
        return isPastExam(m.status) || closedByDate || olderMonth;
      })
      .sort((a, b) => b.year - a.year || b.month - a.month)
      .slice(0, 6);
  }, [months, cycle?.slug]);

  return (
    <div className="cs-app-cohort-panel pb-6">
      <CyberSyncCohortRail className="mt-0" cohortLink="cyber" />

      <section className="cs-app-cohort-exams px-5 pt-5">
        <p className="cs-app-cohort-kicker">Cohort exams</p>
        <h2 className="cs-app-cohort-exams-title">Past &amp; open exams</h2>
        <p className="cs-app-cohort-exams-sub">
          Each monthly cohort has its own exam window. Past exams stay listed by month — results live on the
          leaderboard.
        </p>

        {loading ? (
          <p className="py-8 text-center text-[13px] text-ink-muted">Loading cohorts…</p>
        ) : null}

        {!loading && openExams.length ? (
          <>
            <h3 className="cs-app-cohort-exams-heading">Open now</h3>
            <div className="cs-app-cohort-exam-grid">
              {openExams.map((exam) => (
                <article className="cs-app-cohort-exam-card is-open" key={`open-${exam.slug}`}>
                  <p className="cs-app-cohort-kicker">Exam open</p>
                  <h4>{exam.cohortBannerCode || exam.cohortBannerTitle || exam.label}</h4>
                  <strong>{exam.label}</strong>
                  <ul>
                    <li>
                      <span>Exam window</span>
                      <b>{formatRange(exam.examStartsAt, exam.examEndsAt)}</b>
                    </li>
                    <li>
                      <span>Cohort starts</span>
                      <b>{formatPosterDate(exam.cohortStartsAt)}</b>
                    </li>
                    <li>
                      <span>Duration</span>
                      <b>{exam.durationLabel || "14 weeks"}</b>
                    </li>
                  </ul>
                  <a
                    className="cs-app-cohort-exam-btn"
                    href={`${CYBER}/challenge`}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Write this exam
                  </a>
                </article>
              ))}
            </div>
          </>
        ) : null}

        <h3 className="cs-app-cohort-exams-heading">Previous exams</h3>
        {!loading && pastExams.length ? (
          <div className="cs-app-cohort-exam-grid is-past">
            {pastExams.map((exam) => (
              <article className="cs-app-cohort-exam-card" key={`past-${exam.slug}`}>
                <p className="cs-app-cohort-kicker">Closed</p>
                <h4>{exam.cohortBannerCode || exam.cohortBannerTitle || exam.label}</h4>
                <strong>{exam.label}</strong>
                <ul>
                  <li>
                    <span>Exam window</span>
                    <b>{formatRange(exam.examStartsAt, exam.examEndsAt)}</b>
                  </li>
                  <li>
                    <span>Cohort month</span>
                    <b>
                      {exam.month}/{exam.year}
                    </b>
                  </li>
                  <li>
                    <span>Duration</span>
                    <b>{exam.durationLabel || "14 weeks"}</b>
                  </li>
                  <li>
                    <span>Status</span>
                    <b>{exam.statusLabel || exam.status.replace(/_/g, " ")}</b>
                  </li>
                </ul>
                <a
                  className="cs-app-cohort-exam-btn is-ghost"
                  href={`${CYBER}/leaderboard`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  View results
                </a>
              </article>
            ))}
          </div>
        ) : !loading ? (
          <p className="cs-app-cohort-empty">Previous cohort exams will appear here after each window closes.</p>
        ) : null}

        <a
          className="cs-app-cohort-exam-btn is-ghost mt-4 inline-flex"
          href={`${CYBER}/leaderboard`}
          target="_blank"
          rel="noopener noreferrer"
        >
          Open full leaderboard
        </a>
      </section>
    </div>
  );
}
