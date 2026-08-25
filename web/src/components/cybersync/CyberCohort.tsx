"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { CyberCohortPoster } from "@/components/cybersync/CyberCohortPoster";
import { csFetch, useCyberBase } from "@/lib/cybersync/client";
import { cyberHref } from "@/lib/cybersync/paths";

type Cycle = {
  label: string;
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

function formatPosterDate(iso?: string) {
  if (!iso) return "TBA";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "TBA";
  return d
    .toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" })
    .replace(" ", " ")
    .toUpperCase();
}

function formatRange(start?: string, end?: string) {
  const a = formatPosterDate(start);
  const b = formatPosterDate(end);
  if (a === "TBA" && b === "TBA") return "TBA";
  if (a === b) return a;
  return `${a} - ${b}`;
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

export function CyberCohort({ base: baseProp }: { base?: string }) {
  const hostBase = useCyberBase();
  const base = baseProp ?? hostBase;
  const h = (p: string) => cyberHref(p, base);
  const [cycle, setCycle] = useState<Cycle | null>(null);
  const [months, setMonths] = useState<MonthRow[]>([]);

  useEffect(() => {
    void csFetch<{ cycle: Cycle; months: MonthRow[] }>("/api/cybersync/cycle")
      .then((c) => {
        setCycle(c.cycle);
        setMonths(c.months || []);
      })
      .catch(() => undefined);
  }, []);

  const openExams = months
    .filter((m) => isOpenExam(m) && !isPastExam(m.status))
    .sort((a, b) => b.year - a.year || b.month - a.month);

  const now = new Date();
  const currentMonthKey = now.getUTCFullYear() * 12 + now.getUTCMonth();
  const pastExams = months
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

  return (
    <>
      <CyberCohortPoster base={base} />

      <section className="cs-section cs-cohort-past">
        <div className="cs-shell">
          <p className="cs-kicker">Cohort exams</p>
          <h2>Past &amp; open exams</h2>
          <p className="cs-sub">
            Each monthly cohort has its own exam window. Past exams stay listed by month - results live on the
            leaderboard.
          </p>

          {openExams.length ? (
            <>
              <h3 className="cs-cohort-exam-heading">Open now</h3>
              <div className="cs-cohort-exam-grid">
                {openExams.map((exam) => (
                  <article className="cs-cohort-exam-card is-open" key={`open-${exam.slug}`}>
                    <p className="cs-kicker">Exam open</p>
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
                    <Link className="cs-btn cs-btn-lime" href={h("/challenge")}>
                      Write this exam
                    </Link>
                  </article>
                ))}
              </div>
            </>
          ) : null}

          <h3 className="cs-cohort-exam-heading">Previous exams</h3>
          {pastExams.length ? (
            <div className="cs-cohort-exam-grid is-past">
              {pastExams.map((exam) => (
                <article className="cs-cohort-exam-card" key={`past-${exam.slug}`}>
                  <p className="cs-kicker">Closed</p>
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
                  <Link className="cs-btn cs-btn-ghost" href={h("/leaderboard")}>
                    View results
                  </Link>
                </article>
              ))}
            </div>
          ) : (
            <div className="cs-empty">Previous cohort exams will appear here after each window closes.</div>
          )}

          <div style={{ marginTop: 16 }}>
            <Link className="cs-btn cs-btn-ghost" href={h("/leaderboard")}>
              Open full leaderboard
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
