"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { CyberCohortPoster } from "@/components/cybersync/CyberCohortPoster";
import { CyberHomeTop6 } from "@/components/cybersync/CyberHomeTop6";
import {
  CyberLeaderboardPopup,
  type LbPopupStudent,
} from "@/components/cybersync/CyberLeaderboardPopup";
import { ScholFlexGallery } from "@/components/cybersync/ScholFlexGallery";
import { csFetch } from "@/lib/cybersync/client";
import { cyberHref } from "@/lib/cybersync/paths";

const PATH1_PANELS = [
  {
    id: "p1-exam",
    kind: "exam" as const,
    animLabel: "Laptop typing and pen writing the exam",
    step: "Step 1",
    title: "Write the exam",
    desc: "Anyone from TG / AP colleges can write in that month.",
  },
  {
    id: "p1-lb",
    kind: "leaderboard" as const,
    animLabel: "Live leaderboard bars and ranks moving",
    step: "Step 2",
    title: "Watch the live leaderboard",
    desc: "Your place can rise or fall until the month closes.",
  },
  {
    id: "p1-lock",
    kind: "locked-top3" as const,
    animLabel: "Top 3 podium with lock pulse",
    step: "Step 3",
    title: "Month ends — Top 3 locked",
    desc: "Only the final #1, #2 and #3 on that month’s board are selected.",
  },
  {
    id: "p1-result",
    kind: "result-100" as const,
    animLabel: "100 percent scholarship badge with spark motion",
    step: "Result",
    title: "Those 3 get 100% scholarship",
    desc: "Full CyberSync seat paid — you pay ₹0 for the program seat.",
    result: true,
  },
];

const PATH2_PANELS = [
  {
    id: "p2-exam",
    kind: "exam" as const,
    animLabel: "Laptop typing and pen writing the same exam",
    step: "Step 1",
    title: "Write the same monthly exam",
    desc: "One attempt in the open exam window — same board as everyone.",
  },
  {
    id: "p2-ranks",
    kind: "ranks-456" as const,
    animLabel: "Ranks 4 to 6 with live fill motion",
    step: "Step 2",
    title: "Aim for ranks 4, 5 or 6",
    desc: "Different from Top 3 — this band wins half scholarship.",
  },
  {
    id: "p2-lock",
    kind: "locked-456" as const,
    animLabel: "Ranks 4 to 6 podium with lock pulse",
    step: "Step 3",
    title: "Month ends — #4 #5 #6 locked",
    desc: "If you finish at 4th, 5th or 6th place, you are selected for half seat.",
  },
  {
    id: "p2-result",
    kind: "result-50" as const,
    animLabel: "50 percent scholarship badge with spark motion",
    step: "Result",
    title: "Those 3 get 50% scholarship",
    desc: "Half CyberSync seat fee — you pay only 50%.",
    result: true,
  },
];

type Cycle = {
  id: string;
  slug: string;
  label: string;
  status: string;
  statusLabel?: string;
  durationLabel?: string;
};

type RankRow = {
  rank: number;
  displayName: string;
  scholarship: string;
  score: number;
  collegeName: string;
  publicId?: string;
  emailMasked?: string;
  city?: string;
};

type Board = {
  cycle: Cycle | null;
  thisMonth?: {
    label: string;
    top6: RankRow[];
    rest?: RankRow[];
  };
  top6: RankRow[];
};

type SiteContent = {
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
};

const FALLBACK: SiteContent = {
  heroKicker: "14-week professional cohort",
  heroTitleLine1: "100% Scholarship",
  heroTitleEm: "be in top 3",
  heroLead: [
    "Hands-on Cybersecurity & Ethical Hacking for students across Telangana and Andhra Pradesh.",
    "Take the monthly entrance exam, climb the live leaderboard, and unlock scholarships every cohort.",
    "Train with labs, a team capstone, and an internship track for top teams.",
  ].join("\n\n"),
  heroPointsHeading: "Scholarships",
  heroSupportExtra: [
    "Monthly entrance exam & leaderboard",
    ":: Open to Telangana & Andhra Pradesh colleges",
    ":: Ranks update live on the CyberSync leaderboard",
    "1–3 · 100% scholarship every cohort",
    ":: Full scholarship for the 14-week professional CyberSync program",
    ":: Priority for team projects, mentors, and internship shortlist",
    "4–6 · 50% scholarship every cohort",
    ":: Scholarship support refreshed with every monthly exam",
    ":: Same labs, mentors, and real-time scenario training as top ranks",
  ].join("\n"),
  heroTrainingNote: [
    "After selection, you join 3.5 months of training.",
    "In that training we divide people into a few teams of 2–3. Each team gets tasks, projects, and real-time scenario teaching.",
  ].join("\n\n"),
  ctaLeaderboard: "View Leaderboard",
  ctaApply: "Apply for test",
  trustLine: "14 weeks · 3 modules · team capstone · internship track",
  resultsCardLabel: "Exam results",
  resultsWaitingText: "Waiting for scores",
  partnerHeading: "Bring the cohort to your campus",
  partnerCta: "Partner with CyberSync",
};

export function CyberHome({ base = "/cyber" }: { base?: string }) {
  const [cycle, setCycle] = useState<Cycle | null>(null);
  const [board, setBoard] = useState<Board | null>(null);
  const [content, setContent] = useState<SiteContent>(FALLBACK);
  const [animate, setAnimate] = useState(false);
  const [lbOpen, setLbOpen] = useState(false);
  const [lbStudents, setLbStudents] = useState<LbPopupStudent[]>([]);
  const [lbLoading, setLbLoading] = useState(false);
  const h = (p: string) => cyberHref(p, base);

  useEffect(() => {
    void (async () => {
      try {
        const [c, site] = await Promise.all([
          csFetch<{ cycle: Cycle }>("/api/cybersync/cycle"),
          csFetch<{ content: SiteContent }>("/api/cybersync/content").catch(() => null),
        ]);
        setCycle(c.cycle);
        if (site?.content) setContent({ ...FALLBACK, ...site.content });
        const b = await csFetch<Board>(`/api/cybersync/leaderboard?month=${encodeURIComponent(c.cycle.slug)}&limit=8`);
        setBoard(b);
        requestAnimationFrame(() => setAnimate(true));
      } catch {
        /* empty state */
      }
    })();
  }, []);

  const openLeaderboard = useCallback(async () => {
    setLbOpen(true);
    setLbLoading(true);
    try {
      const slug = cycle?.slug || board?.cycle?.slug || "";
      const q = slug
        ? `/api/cybersync/leaderboard?month=${encodeURIComponent(slug)}&limit=40`
        : "/api/cybersync/leaderboard?limit=40";
      const data = await csFetch<Board>(q);
      const rows = [...(data.thisMonth?.top6 || data.top6 || []), ...(data.thisMonth?.rest || [])];
      const seen = new Set<string>();
      const merged: LbPopupStudent[] = [];
      for (const s of rows) {
        const key = `${s.rank}-${s.publicId || s.displayName}`;
        if (seen.has(key)) continue;
        seen.add(key);
        merged.push({
          rank: s.rank,
          displayName: s.displayName,
          publicId: s.publicId,
          emailMasked: s.emailMasked || "xxxxxxxx@gmail.com",
          collegeName: s.collegeName,
          score: s.score,
          scholarship: s.scholarship,
          city: s.city,
        });
      }
      setLbStudents(merged);
    } catch {
      const fallback = (board?.thisMonth?.top6 || board?.top6 || []).map((s) => ({
        rank: s.rank,
        displayName: s.displayName,
        publicId: s.publicId,
        emailMasked: s.emailMasked || "xxxxxxxx@gmail.com",
        collegeName: s.collegeName,
        score: s.score,
        scholarship: s.scholarship,
        city: s.city,
      }));
      setLbStudents(fallback);
    } finally {
      setLbLoading(false);
    }
  }, [board, cycle?.slug]);

  const top6 = board?.thisMonth?.top6?.length ? board.thisMonth.top6 : board?.top6 || [];
  const leadParas = String(content.heroLead || "")
    .split(/\n+/)
    .map((x) => x.trim())
    .filter(Boolean);
  const pointsHeading = String(content.heroPointsHeading || "").trim() || "Scholarships";

  return (
    <>
      <CyberCohortPoster base={base} />

      <CyberLeaderboardPopup
        open={lbOpen}
        onClose={() => setLbOpen(false)}
        title={board?.thisMonth?.label || cycle?.label || "This month"}
        subtitle="Top scorers · ID · masked email"
        students={lbStudents}
      />

      <section className="cs-shell cs-hero">
        <div className="cs-hero-intro">
          <p className="cs-kicker">{content.heroKicker}</p>
          <h1>
            {content.heroTitleLine1}
            <br />
            <em>{content.heroTitleEm}</em>
          </h1>
          <div className="cs-hero-lead">
            {leadParas.map((para) => (
              <p key={para}>{para}</p>
            ))}
          </div>
          <div className="cs-hero-ctas">
            <button type="button" className="cs-btn cs-btn-lime" onClick={() => void openLeaderboard()}>
              {content.ctaLeaderboard}
            </button>
            <Link className="cs-btn cs-btn-ghost" href={h("/apply")}>
              {content.ctaApply}
            </Link>
          </div>
          <p className="cs-trust">{content.trustLine}</p>
        </div>

        <div className="cs-hero-side">
          <aside className="cs-status-card cs-status-results">
            <div className="cs-status-head">
              <div>
                <p>{content.resultsCardLabel}</p>
                <strong>{board?.thisMonth?.label || cycle?.label || "This month"}</strong>
              </div>
              <button type="button" className="cs-status-view" onClick={() => void openLeaderboard()}>
                View
              </button>
            </div>
            <span className="cs-status-pill">{top6.length ? `Top ${Math.min(6, top6.length)} live` : "Waiting"}</span>
            {top6.length ? (
              <CyberHomeTop6 students={top6.slice(0, 6)} animate={animate} />
            ) : (
              <ul className="cs-cohort-facts">
                <li>
                  <span>Status</span>
                  <strong>{content.resultsWaitingText || "Waiting for scores"}</strong>
                </li>
              </ul>
            )}
          </aside>
        </div>

        <div className="cs-hero-benefits">
          <h2 className="cs-hero-points-heading">{pointsHeading}</h2>

          <div className="cs-gui-stack" aria-label="Scholarship and training paths">
            {/* Path 1 — 100% */}
            <article className="cs-gui-panel is-gold">
              <div className="cs-gui-chrome">
                <span className="cs-gui-dots" aria-hidden="true">
                  <i />
                  <i />
                  <i />
                </span>
                <p className="cs-gui-chrome-title">Path 1 · Top 3 → 100% scholarship</p>
                <span className="cs-gui-badge is-live">Every month</span>
              </div>

              <div className="cs-gui-body">
                <div className="cs-gui-prize-bar">
                  <div className="cs-gui-podium-mini" aria-hidden="true">
                    <span className="is-2">2</span>
                    <span className="is-1">1</span>
                    <span className="is-3">3</span>
                  </div>
                  <div>
                    <h3>100% scholarship</h3>
                    <p>
                      Simple rule: finish the month in <b>#1, #2 or #3</b> on the leaderboard → your full seat is free.
                    </p>
                  </div>
                </div>

                <ScholFlexGallery
                  pathClass="is-path-gold"
                  ariaLabel="Top 3 scholarship process"
                  panels={PATH1_PANELS}
                />
              </div>
            </article>

            {/* Path 2 — 50% */}
            <article className="cs-gui-panel is-silver">
              <div className="cs-gui-chrome">
                <span className="cs-gui-dots" aria-hidden="true">
                  <i />
                  <i />
                  <i />
                </span>
                <p className="cs-gui-chrome-title">Path 2 · Ranks 4–6 → 50% scholarship</p>
                <span className="cs-gui-badge">Every month</span>
              </div>

              <div className="cs-gui-body">
                <div className="cs-gui-prize-bar">
                  <div className="cs-gui-podium-mini is-456" aria-hidden="true">
                    <span className="is-5">5</span>
                    <span className="is-4">4</span>
                    <span className="is-6">6</span>
                  </div>
                  <div>
                    <h3>50% scholarship</h3>
                    <p>
                      Same exam as Path 1. Finish the month in <b>#4, #5 or #6</b> → you pay only half.
                    </p>
                  </div>
                </div>

                <ScholFlexGallery
                  pathClass="is-path-silver"
                  ariaLabel="Ranks 4 to 6 scholarship process"
                  panels={PATH2_PANELS}
                />
              </div>
            </article>

            {/* Path 3 — training */}
            <article className="cs-gui-panel is-train">
              <div className="cs-gui-chrome">
                <span className="cs-gui-dots" aria-hidden="true">
                  <i />
                  <i />
                  <i />
                </span>
                <p className="cs-gui-chrome-title">Path 3 · After selection</p>
                <span className="cs-gui-badge is-train">3.5 months</span>
              </div>

              <div className="cs-gui-body">
                <div className="cs-gui-prize-bar">
                  <div className="cs-gui-meter" aria-hidden="true">
                    <span className="cs-gui-meter-fill" />
                    <em>70%+</em>
                  </div>
                  <div>
                    <h3>Training → internship</h3>
                    <p>
                      After you get a scholarship seat: train for 3.5 months, then score <b>70%+</b> in the final test to
                      unlock internship.
                    </p>
                  </div>
                </div>

                <ol className="cs-bento cs-bento--6" aria-label="Training to internship process">
                  <li className="cs-bento-tile is-tall-a">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src="/assets/cybersync/scholarship/p3-step1-train.jpg?v=2"
                      alt="Students in CyberSync training session"
                      width={720}
                      height={720}
                      loading="lazy"
                      decoding="async"
                    />
                    <div className="cs-bento-label">
                      <strong>3.5 months training</strong>
                      <p>
                        Selected students join the CyberSync program and start the full 3.5-month training journey.
                      </p>
                    </div>
                  </li>
                  <li className="cs-bento-tile is-mid">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src="/assets/cybersync/scholarship/p3-step2-team.jpg?v=2"
                      alt="Small team collaborating on laptops"
                      width={720}
                      height={720}
                      loading="lazy"
                      decoding="async"
                    />
                    <div className="cs-bento-label">
                      <strong>Team of 2–3</strong>
                      <p>We place you in a small team for the whole program so you learn and ship work together.</p>
                    </div>
                  </li>
                  <li className="cs-bento-tile is-tall-c">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src="/assets/cybersync/scholarship/p3-step3-mentor.jpg?v=2"
                      alt="Mentor leading a whiteboard session with the team"
                      width={720}
                      height={720}
                      loading="lazy"
                      decoding="async"
                    />
                    <div className="cs-bento-label">
                      <strong>Mentor connection</strong>
                      <p>Each team is linked with a mentor for guidance, reviews, and real-world feedback.</p>
                    </div>
                  </li>
                  <li className="cs-bento-tile is-wide">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src="/assets/cybersync/scholarship/p3-step4-tasks.jpg?v=2"
                      alt="Team working through live tasks in the office"
                      width={720}
                      height={720}
                      loading="lazy"
                      decoding="async"
                    />
                    <div className="cs-bento-label">
                      <strong>Real-time tasks &amp; issue solving</strong>
                      <p>Live projects, deadlines, and problems you solve with your team — the way real work happens.</p>
                    </div>
                  </li>
                  <li className="cs-bento-tile is-feature">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src="/assets/cybersync/scholarship/p3-step5-exam.jpg?v=2"
                      alt="Students focused during final assessment"
                      width={720}
                      height={720}
                      loading="lazy"
                      decoding="async"
                    />
                    <div className="cs-bento-label">
                      <strong>Final assessment</strong>
                      <p>End-of-program test for everyone in training — this decides your internship unlock.</p>
                    </div>
                  </li>
                  <li className="cs-bento-tile is-dark is-result">
                    <div className="cs-bento-dark">
                      <p>Discover more</p>
                      <strong>Score 70%+ → internship</strong>
                      <ul>
                        <li>Pass the end-of-program test</li>
                        <li>Hit 70% or more</li>
                        <li>Unlock your internship seat</li>
                      </ul>
                    </div>
                  </li>
                </ol>
              </div>
            </article>
          </div>
        </div>
      </section>

      <section className="cs-section">
        <div className="cs-shell">
          <h2>{content.partnerHeading}</h2>
          <Link className="cs-btn cs-btn-orange" href={h("/colleges/partner")}>
            {content.partnerCta}
          </Link>
        </div>
      </section>
    </>
  );
}
