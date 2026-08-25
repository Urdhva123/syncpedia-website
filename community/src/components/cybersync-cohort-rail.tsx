"use client";

import { Link } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";

type Cycle = {
  label?: string;
  slug?: string;
  year?: number;
  month?: number;
  durationLabel?: string;
  cohortBannerTitle?: string;
  cohortBannerCode?: string;
  registrationEndsAt?: string;
  cohortStartsAt?: string;
  examEndsAt?: string;
};

type PosterTone = "blue" | "mix" | "orange";

type Card = {
  tone: PosterTone;
  live: boolean;
  label: string;
  title: string;
  code: string;
  endDate: string;
};

const CYBER_HOME = "https://cyber.syncpedia.in";
const CYBER_APPLY = "https://cyber.syncpedia.in/apply";
const CYBER_COHORT = "https://cyber.syncpedia.in/cohort";
const LOGO_LOCKUP = "https://cyber.syncpedia.in/assets/brand/lockup-white.png";
const LOGO_MARK = "https://cyber.syncpedia.in/assets/brand/mark.png";

const FEATURES = [
  { icon: "shield" as const, label: "Hands-on cyber" },
  { icon: "code" as const, label: "Projects & labs" },
  { icon: "star" as const, label: "Industry mentors" },
  { icon: "brief" as const, label: "Build your career" },
];

function formatPosterDate(iso?: string) {
  if (!iso) return "TBA";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "TBA";
  return d
    .toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" })
    .toUpperCase();
}

function monthEndLabel(year: number, month: number) {
  const d = new Date(Date.UTC(year, month, 0, 12, 0, 0));
  return formatPosterDate(d.toISOString());
}

function monthLabel(year: number, month: number) {
  const d = new Date(Date.UTC(year, month - 1, 1));
  return d.toLocaleString("en-IN", { month: "long", year: "numeric", timeZone: "UTC" });
}

function cohortCodeForMonth(year: number, month: number) {
  const y = Math.floor(Number(year) || 2026);
  const m = Math.min(12, Math.max(1, Math.floor(Number(month) || 1)));
  const anchorYear = 2026;
  const anchorMonth = 8;
  const anchorSlot = (2 - 1) * 12 + 4;
  const delta = y * 12 + m - (anchorYear * 12 + anchorMonth);
  const slot = Math.max(1, anchorSlot + delta);
  const major = Math.floor((slot - 1) / 12) + 1;
  const minor = ((slot - 1) % 12) + 1;
  return { code: `${major}.${minor}`, title: `COHORT ${major}.${minor}` };
}

function shiftMonth(year: number, month: number, delta: number) {
  const d = new Date(Date.UTC(year, month - 1 + delta, 1));
  return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1 };
}

function parseCycleYm(cycle: Cycle | null): { year: number; month: number } {
  if (cycle?.year && cycle?.month) return { year: cycle.year, month: cycle.month };
  const m = String(cycle?.slug || "").match(/^(\d{4})-(\d{2})$/);
  if (m) return { year: Number(m[1]), month: Number(m[2]) };
  const now = new Date();
  return { year: now.getUTCFullYear(), month: now.getUTCMonth() + 1 };
}

function apiBase() {
  const fromEnv =
    (typeof import.meta !== "undefined" && import.meta.env?.VITE_API_URL) ||
    "https://api.syncpedia.in";
  return String(fromEnv).replace(/\/$/, "");
}

function FeatureIcon({ name }: { name: (typeof FEATURES)[number]["icon"] }) {
  if (name === "shield") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path
          fill="currentColor"
          d="M12 2 4 5v6c0 5 3.4 9.4 8 11 4.6-1.6 8-6 8-11V5l-8-3Zm0 2.2 6 2.25V11c0 3.9-2.5 7.3-6 8.7C8.5 18.3 6 14.9 6 11V6.45l6-2.25Z"
        />
      </svg>
    );
  }
  if (name === "code") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path
          fill="currentColor"
          d="M8.5 7.5 3 12l5.5 4.5 1.2-1.5L5.8 12l3.9-3zm7 0-1.2 1.5L18.2 12l-3.9 3 1.2 1.5L21 12zM4 19h16v2H4z"
        />
      </svg>
    );
  }
  if (name === "star") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path
          fill="currentColor"
          d="M12 3a4 4 0 1 1 0 8 4 4 0 0 1 0-8Zm0 10c3.9 0 7 2 7 4.5V20H5v-2.5C5 15 8.1 13 12 13Zm6.2-8.8 1.1 2.2 2.4.4-1.7 1.7.4 2.4-2.2-1.1-2.2 1.1.4-2.4-1.7-1.7 2.4-.4 1.1-2.2Z"
        />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="currentColor"
        d="M8 7V5h8v2h3v2H5V7h3Zm-3 4h14v9a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-9Zm4 2v7h2v-7H9Zm4 0v7h2v-7h-2Z"
      />
    </svg>
  );
}

function CohortCardShell({
  className,
  href,
  external,
  children,
}: {
  className: string;
  href: string;
  external?: boolean;
  children: ReactNode;
}) {
  if (external) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className={className}>
        {children}
      </a>
    );
  }
  return (
    <Link to="/courses" search={{ tab: "cohorts" }} className={className}>
      {children}
    </Link>
  );
}

/**
 * Same CyberSync cohort poster look as cyber.syncpedia.in, sized for the app pager.
 */
export function CyberSyncCohortRail({
  className,
  cohortLink = "app",
}: {
  className?: string;
  cohortLink?: "app" | "cyber";
}) {
  const [cycle, setCycle] = useState<Cycle | null>(null);
  const railRef = useRef<HTMLDivElement | null>(null);
  const pauseRef = useRef(false);
  const toCyber = cohortLink === "cyber";
  const qrSrc = `https://api.qrserver.com/v1/create-qr-code/?size=160x160&margin=6&data=${encodeURIComponent(CYBER_APPLY)}`;

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const res = await fetch(`${apiBase()}/api/cybersync/cycle`, {
          headers: { Accept: "application/json" },
          cache: "no-store",
        });
        const data = (await res.json().catch(() => ({}))) as { cycle?: Cycle };
        if (!cancelled && data.cycle) setCycle(data.cycle);
      } catch {
        /* calendar fallback */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const cards = useMemo(() => {
    const ym = parseCycleYm(cycle);
    const title =
      cycle?.cohortBannerTitle || cycle?.cohortBannerCode || cohortCodeForMonth(ym.year, ym.month).title;
    const code = cycle?.cohortBannerCode || cohortCodeForMonth(ym.year, ym.month).code;
    const endDate = formatPosterDate(
      cycle?.registrationEndsAt || cycle?.examEndsAt || cycle?.cohortStartsAt,
    );
    const current: Card = {
      tone: "blue",
      live: true,
      label: cycle?.label || monthLabel(ym.year, ym.month),
      title,
      code,
      endDate: endDate === "TBA" ? monthEndLabel(ym.year, ym.month) : endDate,
    };
    const next1 = shiftMonth(ym.year, ym.month, 1);
    const next2 = shiftMonth(ym.year, ym.month, 2);
    const c1 = cohortCodeForMonth(next1.year, next1.month);
    const c2 = cohortCodeForMonth(next2.year, next2.month);
    return [
      current,
      {
        tone: "mix" as const,
        live: false,
        label: monthLabel(next1.year, next1.month),
        title: c1.title,
        code: c1.code,
        endDate: monthEndLabel(next1.year, next1.month),
      },
      {
        tone: "orange" as const,
        live: false,
        label: monthLabel(next2.year, next2.month),
        title: c2.title,
        code: c2.code,
        endDate: monthEndLabel(next2.year, next2.month),
      },
    ];
  }, [cycle]);

  const slideCount = cards.length;

  useEffect(() => {
    const rail = railRef.current;
    if (!rail || slideCount < 2) return;
    if (typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }
    const dwellMs = [4200, 3000, 3000];
    let index = 0;
    let timer = 0;
    let cancelled = false;

    const schedule = (wait: number) => {
      timer = window.setTimeout(tick, wait);
    };

    const tick = () => {
      if (cancelled) return;
      if (!pauseRef.current) {
        const kids = Array.from(rail.children) as HTMLElement[];
        if (kids.length) {
          index = (index + 1) % kids.length;
          kids[index]?.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
        }
      }
      schedule(dwellMs[index] ?? 3000);
    };

    schedule(dwellMs[0] ?? 4200);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [slideCount]);

  return (
    <div className={["cs-app-cohort", className ?? "mt-4"].filter(Boolean).join(" ")}>
      <div
        ref={railRef}
        className="cs-app-cohort-rail no-scrollbar"
        onPointerEnter={() => {
          pauseRef.current = true;
        }}
        onPointerLeave={() => {
          pauseRef.current = false;
        }}
      >
        {cards.map((card) => {
          const ticker = [
            `Hello · Welcome to CyberSync`,
            `Upcoming cohort · ${card.label}`,
            `${card.title} · ${card.code}`,
            `Duration · 14 weeks`,
            `Registration ends · ${card.endDate}`,
            card.live ? `Exam open · ${card.label}` : `Next window · ${card.label}`,
            `Telangana + Andhra Pradesh`,
            `#cybersync`,
          ];
          const tickerLoop = [...ticker, ...ticker];

          return (
            <CohortCardShell
              key={`${card.tone}-${card.code}`}
              href={CYBER_COHORT}
              external={toCyber}
              className={`cs-app-cohort-card is-poster is-${card.tone}${card.live ? "" : " is-soon"}`}
            >
              <div className="cs-app-poster-mark" aria-hidden="true">
                <img src={LOGO_MARK} alt="" />
              </div>

              <header className="cs-app-poster-top">
                <img src={LOGO_LOCKUP} alt="Syncpedia" className="cs-app-poster-logo" />
                {!card.live ? (
                  <span className="cs-app-cohort-soon">Coming soon</span>
                ) : (
                  <span className="cs-app-poster-hash">#cybersync</span>
                )}
              </header>

              <div className="cs-app-poster-hello" aria-hidden="true">
                <div className="cs-app-poster-hello-track">
                  {tickerLoop.map((item, i) => (
                    <span key={`${card.code}-${i}`}>
                      {item}
                      <i>·</i>
                    </span>
                  ))}
                </div>
              </div>

              <div className="cs-app-poster-mid">
                <div className="cs-app-poster-copy">
                  <p className="cs-app-cohort-month">{card.label}</p>
                  <h2 className="cs-app-cohort-title">
                    <span className="is-light">{card.title}</span>
                    <span className="is-dark">Registration starts!</span>
                  </h2>
                  <div className="cs-app-poster-pills">
                    <div className="cs-app-poster-demo">
                      <span className="cs-app-poster-demo-icon" aria-hidden="true">
                        <svg viewBox="0 0 24 24">
                          <path
                            fill="currentColor"
                            d="M7 2h2v2h6V2h2v2h3v18H4V4h3V2Zm11 8H6v10h12V10Zm-9 2h2v2H9v-2Zm4 0h2v2h-2v-2Zm-4 4h2v2H9v-2Zm4 0h2v2h-2v-2Z"
                          />
                        </svg>
                      </span>
                      <strong>Free 1:1 demo</strong>
                    </div>
                    <div className="cs-app-poster-deadline">
                      <span>
                        End date for <em>{card.code}</em>
                      </span>
                      <i aria-hidden="true" />
                      <span>
                        By <b>{card.endDate}</b>
                      </span>
                    </div>
                  </div>
                </div>

                <div className="cs-app-poster-cta">
                  <img className="cs-app-poster-qr" src={qrSrc} alt="" width={64} height={64} />
                  <p className="cs-app-poster-register">
                    Register <span>now</span>
                  </p>
                  <span className={`cs-app-cohort-btn${card.live ? "" : " is-disabled"}`}>
                    {card.live ? "Apply" : "Soon"}
                  </span>
                  <p className="cs-app-poster-url">cyber.syncpedia.in</p>
                </div>
              </div>

              <ul className="cs-app-poster-features">
                {FEATURES.map((f) => (
                  <li key={f.label}>
                    <span className="cs-app-poster-feature-icon">
                      <FeatureIcon name={f.icon} />
                    </span>
                    <strong>{f.label}</strong>
                  </li>
                ))}
              </ul>
            </CohortCardShell>
          );
        })}
      </div>
    </div>
  );
}
