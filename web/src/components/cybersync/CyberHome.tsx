"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { CyberCohortPoster } from "@/components/cybersync/CyberCohortPoster";
import { CyberHomeTop6 } from "@/components/cybersync/CyberHomeTop6";
import {
  CyberLeaderboardPopup,
  type LbPopupStudent,
} from "@/components/cybersync/CyberLeaderboardPopup";
import { Path1Journey } from "@/components/cybersync/Path1Journey";
import { Path2Journey } from "@/components/cybersync/Path2Journey";
import { Path3CineGallery } from "@/components/cybersync/Path3CineGallery";
import { csFetch } from "@/lib/cybersync/client";
import { cyberHref } from "@/lib/cybersync/paths";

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
            <article className="cs-gui-panel is-gold is-p1-glass is-p1-story">
              <div className="cs-gui-chrome">
                <span className="cs-gui-dots" aria-hidden="true">
                  <i />
                  <i />
                  <i />
                </span>
                <p className="cs-gui-chrome-title">Path 1 · Top 3 → 100% scholarship</p>
                <span className="cs-gui-badge is-live">Every month</span>
              </div>

              <div className="cs-gui-body is-p1">
                <Path1Journey />
              </div>
            </article>

            {/* Path 2 — 50% */}
            <article className="cs-gui-panel is-silver is-p2-dash is-p2-story">
              <div className="cs-gui-chrome">
                <span className="cs-gui-dots" aria-hidden="true">
                  <i />
                  <i />
                  <i />
                </span>
                <p className="cs-gui-chrome-title">Path 2 · Ranks 4–6 → 50% scholarship</p>
                <span className="cs-gui-badge">Every month</span>
              </div>

              <div className="cs-gui-body is-p2">
                <Path2Journey />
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

              <div className="cs-gui-body is-p3">
                <Path3CineGallery />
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
