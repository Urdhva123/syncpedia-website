"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  CyberLeaderboardPopup,
  type LbPopupStudent,
} from "@/components/cybersync/CyberLeaderboardPopup";
import { CyberTop6Bars } from "@/components/cybersync/CyberTop6Bars";
import { csFetch, useCyberBase } from "@/lib/cybersync/client";
import { cyberHref } from "@/lib/cybersync/paths";

type Student = {
  rank: number;
  displayName: string;
  collegeName: string;
  collegeSlug: string;
  city: string;
  score: number;
  percentile: number;
  scholarship: string;
  status: string;
  isSeed?: boolean;
  publicId?: string;
  emailMasked?: string;
};

type Board = {
  cycle: { slug: string; label: string; status: string; published: boolean } | null;
  thisMonth: { slug: string; label: string; top6: Student[]; rest: Student[] } | null;
  lastMonth: { slug: string; label: string; top6: Student[] } | null;
  pastCohorts: {
    slug: string;
    label: string;
    month: number;
    year: number;
    top6: Student[];
    students: Student[];
  }[];
  openCohorts: { slug: string; label: string; examStartsAt: string; examEndsAt: string }[];
  blend: { realWriters: number; realSlotsInTop6: number; seedInTop6: number };
  howItWorks: { summary: string; rules: string[]; formula: string };
  methodology: { summary: string; formula: string };
};

function toPopupRows(students: Student[]): LbPopupStudent[] {
  return students.map((s) => ({
    rank: s.rank,
    displayName: s.displayName,
    publicId: s.publicId,
    emailMasked: s.emailMasked || "xxxxxxxx@gmail.com",
    collegeName: s.collegeName,
    score: s.score,
    scholarship: s.scholarship,
    city: s.city,
  }));
}

function monthStudents(month: { top6?: Student[]; rest?: Student[]; students?: Student[] } | null | undefined) {
  if (!month) return [] as Student[];
  if (month.students?.length) return month.students;
  return [...(month.top6 || []), ...(month.rest || [])];
}

export default function LeaderboardPage() {
  const base = useCyberBase();
  const h = (p: string) => cyberHref(p, base);
  const [board, setBoard] = useState<Board | null>(null);
  const [animate, setAnimate] = useState(false);
  const [pastSlug, setPastSlug] = useState("");
  const [intro, setIntro] = useState("");
  const [lbCopy, setLbCopy] = useState({
    leaderboardKicker: "Telangana + Andhra Pradesh",
    leaderboardTitle: "Cohort exam leaderboard",
  });
  const [popupOpen, setPopupOpen] = useState(false);
  const [popupTitle, setPopupTitle] = useState("Leaderboard");
  const [popupStudents, setPopupStudents] = useState<LbPopupStudent[]>([]);

  useEffect(() => {
    void (async () => {
      try {
        const [data, site] = await Promise.all([
          csFetch<Board>("/api/cybersync/leaderboard?limit=40"),
          csFetch<{
            content: {
              leaderboardIntro?: string;
              leaderboardKicker?: string;
              leaderboardTitle?: string;
            };
          }>("/api/cybersync/content").catch(() => null),
        ]);
        setBoard(data);
        if (site?.content?.leaderboardIntro) setIntro(site.content.leaderboardIntro);
        if (site?.content) {
          setLbCopy({
            leaderboardKicker: site.content.leaderboardKicker || "Telangana + Andhra Pradesh",
            leaderboardTitle: site.content.leaderboardTitle || "Cohort exam leaderboard",
          });
        }
        const firstPast = data.pastCohorts?.[0]?.slug || "";
        setPastSlug(firstPast);
        requestAnimationFrame(() => setAnimate(true));
      } catch {
        /* empty */
      }
    })();
  }, []);

  const closePopup = useCallback(() => setPopupOpen(false), []);

  const openPopup = useCallback((title: string, students: Student[]) => {
    const rows = students.filter(Boolean);
    setPopupTitle(title);
    setPopupStudents(toPopupRows(rows));
    setPopupOpen(true);
  }, []);

  const thisMonth = board?.thisMonth;
  const lastMonth = board?.lastMonth;
  const thisTop6 = (thisMonth?.top6 || []).slice(0, 6);
  const lastTop6 = (lastMonth?.top6 || []).slice(0, 6);
  const rest = (thisMonth?.rest || []).filter((s) => s.rank > 6);
  const thisAll = monthStudents(thisMonth);
  const pastCohorts = board?.pastCohorts || [];
  const activePast = pastCohorts.find((c) => c.slug === pastSlug) || pastCohorts[0] || null;
  const canViewThis = thisAll.length > 0 || thisTop6.length > 0;
  const canViewLast = lastTop6.length > 0;

  return (
    <section className="cs-section cs-lb-page">
      <CyberLeaderboardPopup
        open={popupOpen}
        onClose={closePopup}
        title={popupTitle}
        students={popupStudents}
      />

      <div className="cs-shell">
        <p className="cs-kicker">{lbCopy.leaderboardKicker}</p>
        <h2>{lbCopy.leaderboardTitle}</h2>
        <p className="cs-sub">
          {intro ||
            board?.howItWorks?.summary ||
            "Ranks update from cohort exam scores. Top 6 mix campus leaders with real writers as more students write."}
        </p>
        <p className="cs-lb-tap-hint">Tap View or a board row to open the live podium popup.</p>

        <div className="cs-lb-split">
          <article className="cs-lb-panel is-tappable">
            <header>
              <div>
                <p className="cs-kicker">This month</p>
                <h3>{thisMonth?.label || "Current cohort"}</h3>
              </div>
              <button
                type="button"
                className="cs-lb-open-btn"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  openPopup(thisMonth?.label || "This month", thisAll.length ? thisAll : thisTop6);
                }}
                disabled={!canViewThis}
              >
                View
              </button>
            </header>
            {thisTop6.length ? (
              <CyberTop6Bars
                students={thisTop6}
                animate={animate}
                showScholarship
                showScore={false}
                limit={6}
                onOpen={() => openPopup(thisMonth?.label || "This month", thisAll.length ? thisAll : thisTop6)}
              />
            ) : (
              <div className="cs-empty">Top 6 appears as soon as this month&apos;s board is live.</div>
            )}
          </article>

          <article className="cs-lb-panel cs-lb-panel-last is-tappable">
            <header>
              <div>
                <p className="cs-kicker">Last month</p>
                <h3>{lastMonth?.label || "Previous cohort"}</h3>
              </div>
              <button
                type="button"
                className="cs-lb-open-btn"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  openPopup(lastMonth?.label || "Last month", lastTop6);
                }}
                disabled={!canViewLast}
              >
                View
              </button>
            </header>
            {lastTop6.length ? (
              <CyberTop6Bars
                students={lastTop6}
                animate={animate}
                showScholarship
                showScore={false}
                limit={6}
                onOpen={() => openPopup(lastMonth?.label || "Last month", lastTop6)}
              />
            ) : (
              <div className="cs-empty">No previous month snapshot yet.</div>
            )}
          </article>
        </div>

        {rest.length ? (
          <article className="cs-lb-panel cs-lb-rest-full">
            <header>
              <div>
                <p className="cs-kicker">This month · places 7+</p>
                <h3>Full board</h3>
              </div>
              <button
                type="button"
                className="cs-lb-open-btn"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  openPopup(thisMonth?.label || "This month", thisAll);
                }}
              >
                View
              </button>
            </header>
            <ol className="cs-lb-rest">
              {rest.map((s) => (
                <li key={`rest-${s.rank}`}>
                  <button
                    type="button"
                    className="cs-lb-rest-row"
                    onClick={() => openPopup(thisMonth?.label || "This month", thisAll)}
                  >
                    <span>#{String(s.rank).padStart(2, "0")}</span>
                    <div>
                      <strong>{s.displayName}</strong>
                      <em>
                        {s.collegeName}
                        {s.city ? ` · ${s.city}` : ""}
                      </em>
                    </div>
                  </button>
                </li>
              ))}
            </ol>
          </article>
        ) : null}

        <div className="cs-lb-how">
          <h3>How places work</h3>
          <ul>
            {(board?.howItWorks?.rules || []).map((rule) => (
              <li key={rule}>{rule}</li>
            ))}
          </ul>
          {board?.openCohorts?.length ? (
            <p className="cs-sub" style={{ marginTop: 12 }}>
              Open to write now: {board.openCohorts.map((c) => c.label).join(" · ")}. One attempt per calendar month.{" "}
              <Link href={h("/challenge")}>Take the challenge</Link>
            </p>
          ) : (
            <p className="cs-sub" style={{ marginTop: 12 }}>
              <Link href={h("/challenge")}>Take the challenge</Link> when the next write window opens.
            </p>
          )}
        </div>

        <div className="cs-lb-past">
          <h3>Past cohort results</h3>
          {pastCohorts.length ? (
            <>
              <div className="cs-lb-past-months" role="tablist" aria-label="Past cohort months">
                {pastCohorts.map((cohort) => {
                  const on = activePast?.slug === cohort.slug;
                  return (
                    <button
                      key={cohort.slug}
                      type="button"
                      role="tab"
                      aria-selected={on}
                      className={`cs-lb-month-chip${on ? " is-on" : ""}`}
                      onClick={() => setPastSlug(cohort.slug)}
                    >
                      {cohort.label}
                    </button>
                  );
                })}
              </div>
              {activePast ? (
                <article className="cs-lb-past-card" key={activePast.slug}>
                  <header className="cs-lb-past-card-head">
                    <h4>{activePast.label}</h4>
                    <button
                      type="button"
                      className="cs-lb-open-btn"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        openPopup(
                          activePast.label,
                          activePast.students?.length ? activePast.students : activePast.top6,
                        );
                      }}
                    >
                      View
                    </button>
                  </header>
                  <CyberTop6Bars
                    students={activePast.top6}
                    animate={animate}
                    showScholarship={false}
                    showScore={false}
                    compact
                    limit={6}
                    onOpen={() =>
                      openPopup(
                        activePast.label,
                        activePast.students?.length ? activePast.students : activePast.top6,
                      )
                    }
                  />
                </article>
              ) : null}
            </>
          ) : (
            <div className="cs-empty">Past cohorts will stack here after each month closes.</div>
          )}
        </div>
      </div>
    </section>
  );
}
