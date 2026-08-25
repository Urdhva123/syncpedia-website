"use client";

import Link from "next/link";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties, ReactNode, RefObject, TransitionEvent } from "react";
import { BRAND_LOGOS } from "@/lib/brand-logos";
import { csFetch, useCyberBase } from "@/lib/cybersync/client";
import { cyberHref } from "@/lib/cybersync/paths";

const POSTER_W = 1920;
/** Compact design height so content fills the frame (no empty middle band). */
const POSTER_H = 720;

function usePosterFitScale() {
  const frameRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);

  useLayoutEffect(() => {
    const el = frameRef.current;
    if (!el) return;

    const measure = () => {
      const w = el.clientWidth || el.getBoundingClientRect().width;
      if (w > 0) setScale(Math.min(1, w / POSTER_W));
    };

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const scaleStyle = useMemo(
    () =>
      ({
        ["--cs-poster-s" as string]: String(scale),
        transform: `scale(${scale})`,
      }) as CSSProperties,
    [scale],
  );

  return { frameRef, scaleStyle };
}

function PosterFitFrame({
  frameRef,
  scaleStyle,
  children,
}: {
  frameRef: RefObject<HTMLDivElement | null>;
  scaleStyle: CSSProperties;
  children: ReactNode;
}) {
  return (
    <div className="cs-poster-frame" ref={frameRef}>
      <div className="cs-poster-scale" style={scaleStyle}>
        {children}
      </div>
    </div>
  );
}

type Cycle = {
  label: string;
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

type MonthRow = {
  slug: string;
  label: string;
  status: string;
  examStartsAt?: string;
  examEndsAt?: string;
};

type PosterTone = "blue" | "mix" | "orange";

type PosterCardModel = {
  tone: PosterTone;
  live: boolean;
  label: string;
  title: string;
  code: string;
  endDate: string;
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

function monthEndLabel(year: number, month: number) {
  const d = new Date(Date.UTC(year, month, 0, 12, 0, 0));
  return formatPosterDate(d.toISOString());
}

function monthLabel(year: number, month: number) {
  const d = new Date(Date.UTC(year, month - 1, 1));
  return d.toLocaleString("en-IN", { month: "long", year: "numeric", timeZone: "UTC" });
}

/** Mirror of server cohortCodeForMonth — August 2026 = 2.4 */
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

const FEATURE_ICONS = ["shield", "code", "star"] as const;

function FeatureIcon({ name }: { name: (typeof FEATURE_ICONS)[number] }) {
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

function PosterCard({
  card,
  copy,
  tickerLoop,
  applyHref,
  qrSrc,
}: {
  card: PosterCardModel;
  copy: {
    posterDemoLabel: string;
    posterRegisterLabel: string;
    posterApplyCta: string;
    posterSiteUrl: string;
    posterTitleSuffix: string;
    features: string[];
  };
  tickerLoop: string[];
  applyHref: string;
  qrSrc: string;
}) {
  const registerParts = copy.posterRegisterLabel.includes(" ")
    ? {
        lead: copy.posterRegisterLabel.split(" ").slice(0, -1).join(" "),
        last: copy.posterRegisterLabel.split(" ").slice(-1)[0],
      }
    : { lead: "", last: copy.posterRegisterLabel };

  return (
    <article className={`cs-poster-inner is-${card.tone}${card.live ? "" : " is-soon"}`}>
      <div className="cs-poster-mark" aria-hidden="true">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={BRAND_LOGOS.mark} alt="" />
      </div>

      <header className="cs-poster-top">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={BRAND_LOGOS.lockupMono} alt="Syncpedia" className="cs-poster-logo" />
        <span className="cs-poster-hash">#cybersync</span>
      </header>

      {!card.live ? (
        <div className="cs-poster-soon-bar is-fullbleed" aria-label="Coming soon">
          <div className="cs-poster-soon-bar-track">
            {Array.from({ length: 12 }, (_, i) => (
              <span key={`${card.code}-bar-${i}`}>
                Coming soon
                <i aria-hidden="true">·</i>
                {card.title}
                <i aria-hidden="true">·</i>
                {card.label}
                <i aria-hidden="true">·</i>
              </span>
            ))}
          </div>
        </div>
      ) : null}

      <div className="cs-poster-hello" aria-label="Upcoming cohort updates" hidden>
        <div className="cs-poster-hello-track">
          {tickerLoop.map((item, i) => (
            <span key={`${card.tone}-${item}-${i}`}>
              {item}
              <i aria-hidden="true">·</i>
            </span>
          ))}
        </div>
      </div>

      <div className="cs-poster-main">
        <div className="cs-poster-copy">
          <div className="cs-poster-copy-head">
            <p className="cs-poster-month">{card.label}</p>
            <h1>
              <span className="cs-poster-title-light">{card.title}</span>
              <span className="cs-poster-title-dark">{copy.posterTitleSuffix}</span>
            </h1>
            <div className="cs-poster-rule" aria-hidden="true" />
          </div>

          <div className="cs-poster-copy-meta">
            <div className="cs-poster-demo">
              <span className="cs-poster-demo-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24">
                  <path
                    fill="currentColor"
                    d="M7 2h2v2h6V2h2v2h3v18H4V4h3V2Zm11 8H6v10h12V10Zm-9 2h2v2H9v-2Zm4 0h2v2h-2v-2Zm-4 4h2v2H9v-2Zm4 0h2v2h-2v-2Z"
                  />
                </svg>
              </span>
              <strong>{copy.posterDemoLabel}</strong>
            </div>

            <div className="cs-poster-deadline">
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

        <div className="cs-poster-cta-panel">
          <div className="cs-poster-cta">
            <div className="cs-poster-cta-text">
              <p>
                {registerParts.lead ? (
                  <>
                    {registerParts.lead} <span>{registerParts.last}</span>
                  </>
                ) : (
                  <span>{registerParts.last}</span>
                )}
              </p>
              {card.live ? (
                <Link className="cs-btn cs-btn-lime" href={applyHref}>
                  {copy.posterApplyCta}
                </Link>
              ) : (
                <span className="cs-btn cs-btn-lime is-disabled" aria-disabled="true">
                  Coming soon
                </span>
              )}
              <p className="cs-poster-url">{copy.posterSiteUrl}</p>
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              className="cs-poster-qr"
              src={qrSrc}
              alt={card.live ? "QR code to register" : "QR code — registration coming soon"}
              width={200}
              height={200}
            />
          </div>
        </div>
      </div>

      <ul className="cs-poster-features">
        {copy.features.slice(0, 3).map((feat, i) => (
          <li key={`${card.tone}-${feat}`} className={`is-shade-${(i % 3) + 1}`}>
            <span className="cs-poster-feature-icon">
              <FeatureIcon name={FEATURE_ICONS[i] || "shield"} />
            </span>
            <strong>{feat}</strong>
          </li>
        ))}
      </ul>
    </article>
  );
}

function posterLoopForCard(card: PosterCardModel, liveTicker: string[]): string[] {
  if (card.live) return liveTicker;
  const soon = [
    "Coming soon",
    `${card.title}`,
    `Upcoming · ${card.label}`,
    "Coming soon",
    `Registration ends · ${card.endDate}`,
    "Coming soon",
    "Telangana + Andhra Pradesh",
    "#cybersync",
  ];
  return [...soon, ...soon];
}

/** Full-bleed cohort registration poster (home first fold + cohort page hero). */
export function CyberCohortPoster({
  base: baseProp,
  carousel = true,
}: {
  base?: string;
  /** Home: auto-slide 3 month cards. Cohort page: current card only. */
  carousel?: boolean;
}) {
  const hostBase = useCyberBase();
  const base = baseProp ?? hostBase;
  const h = (p: string) => cyberHref(p, base);
  const [cycle, setCycle] = useState<Cycle | null>(null);
  const [months, setMonths] = useState<MonthRow[]>([]);
  const [copy, setCopy] = useState({
    posterDemoLabel: "Free 1:1 demo registration",
    posterRegisterLabel: "Register now",
    posterApplyCta: "Apply for cohort",
    posterSiteUrl: "cyber.syncpedia.in",
    posterTitleSuffix: "Registration starts!",
    posterTicker: "",
    features: [
      "Hands-on cybersecurity training",
      "Real-world projects & labs",
      "Learn from industry mentors",
    ],
  });

  useEffect(() => {
    void csFetch<{ cycle: Cycle; months: MonthRow[] }>("/api/cybersync/cycle")
      .then((c) => {
        setCycle(c.cycle);
        setMonths(c.months || []);
      })
      .catch(() => undefined);
    void csFetch<{
      content: {
        posterDemoLabel?: string;
        posterRegisterLabel?: string;
        posterApplyCta?: string;
        posterSiteUrl?: string;
        posterTitleSuffix?: string;
        posterTicker?: string;
        posterFeature1?: string;
        posterFeature2?: string;
        posterFeature3?: string;
        posterFeature4?: string;
      };
    }>("/api/cybersync/content")
      .then((r) => {
        const c = r.content || {};
        setCopy({
          posterDemoLabel: c.posterDemoLabel || "Free 1:1 demo registration",
          posterRegisterLabel: c.posterRegisterLabel || "Register now",
          posterApplyCta: c.posterApplyCta || "Apply for cohort",
          posterSiteUrl: c.posterSiteUrl || "cyber.syncpedia.in",
          posterTitleSuffix: c.posterTitleSuffix || "Registration starts!",
          posterTicker: String(c.posterTicker || "").trim(),
          features: [
            c.posterFeature1 || "Hands-on cybersecurity training",
            c.posterFeature2 || "Real-world projects & labs",
            c.posterFeature3 || c.posterFeature4 || "Learn from industry mentors",
          ]
            .filter(Boolean)
            .slice(0, 3),
        });
      })
      .catch(() => undefined);
  }, []);

  const ym = parseCycleYm(cycle);
  const title = cycle?.cohortBannerTitle || cycle?.cohortBannerCode || cohortCodeForMonth(ym.year, ym.month).title;
  const code = cycle?.cohortBannerCode || cohortCodeForMonth(ym.year, ym.month).code;
  const endDate = formatPosterDate(cycle?.registrationEndsAt || cycle?.examEndsAt || cycle?.cohortStartsAt);
  const applyUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}${h("/apply")}`
      : `https://cyber.syncpedia.in${h("/apply") || "/apply"}`;
  const qrSrc = `https://api.qrserver.com/v1/create-qr-code/?size=220x220&margin=8&data=${encodeURIComponent(applyUrl)}`;

  const openExams = months
    .filter((m) => isOpenExam(m) && !isPastExam(m.status))
    .sort((a, b) => String(b.label).localeCompare(String(a.label)));

  const upcoming = [...months].filter((m) => !isPastExam(m.status)).slice(0, 4);

  const autoTicker = [
    `Hello · Welcome to CyberSync`,
    cycle?.label ? `Upcoming cohort · ${cycle.label}` : null,
    title ? `${title} · ${code}` : null,
    cycle?.durationLabel ? `Duration · ${cycle.durationLabel}` : null,
    endDate !== "TBA" ? `Registration ends · ${endDate}` : null,
    cycle?.cohortStartsAt ? `Cohort starts · ${formatPosterDate(cycle.cohortStartsAt)}` : null,
    ...openExams.map((o) => `Exam open · ${o.label}`),
    ...upcoming.map((m) => `Upcoming · ${m.label}`),
    `Telangana + Andhra Pradesh`,
    `#cybersync`,
  ].filter(Boolean) as string[];

  const manualTicker = copy.posterTicker
    .split("\n")
    .map((x) => x.trim())
    .filter(Boolean);
  const tickerItems = manualTicker.length ? manualTicker : autoTicker;
  const tickerLoop = [...tickerItems, ...tickerItems];

  const cards: PosterCardModel[] = useMemo(() => {
    const current: PosterCardModel = {
      tone: "blue",
      live: true,
      label: cycle?.label || monthLabel(ym.year, ym.month),
      title,
      code,
      endDate,
    };
    if (!carousel) return [current];

    const next1 = shiftMonth(ym.year, ym.month, 1);
    const next2 = shiftMonth(ym.year, ym.month, 2);
    const c1 = cohortCodeForMonth(next1.year, next1.month);
    const c2 = cohortCodeForMonth(next2.year, next2.month);
    return [
      current,
      {
        tone: "mix",
        live: false,
        label: monthLabel(next1.year, next1.month),
        title: c1.title,
        code: c1.code,
        endDate: monthEndLabel(next1.year, next1.month),
      },
      {
        tone: "orange",
        live: false,
        label: monthLabel(next2.year, next2.month),
        title: c2.title,
        code: c2.code,
        endDate: monthEndLabel(next2.year, next2.month),
      },
    ];
  }, [carousel, ym.year, ym.month, cycle?.label, title, code, endDate]);

  const [activeIndex, setActiveIndex] = useState(0);
  const [trackIndex, setTrackIndex] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);
  const [instantJump, setInstantJump] = useState(false);
  const [paused, setPaused] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);
  const animatingRef = useRef(false);
  const trackIndexRef = useRef(0);
  const dwellTimerRef = useRef(0);
  const { frameRef, scaleStyle } = usePosterFitScale();

  const DWELL_MS = 4200;

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduceMotion(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    trackIndexRef.current = trackIndex;
  }, [trackIndex]);

  useEffect(() => {
    animatingRef.current = isAnimating;
  }, [isAnimating]);

  const slideCount = cards.length;
  /** Real slides + clone of first for seamless loop forward */
  const trackSlides = useMemo(() => {
    if (!carousel || slideCount < 2) return cards;
    return [...cards, cards[0]!];
  }, [carousel, cards, slideCount]);

  const moveTrackTo = useCallback(
    (nextTrack: number) => {
      if (animatingRef.current) return;
      if (reduceMotion) {
        const logical = ((nextTrack % slideCount) + slideCount) % slideCount;
        setActiveIndex(logical);
        setTrackIndex(logical);
        trackIndexRef.current = logical;
        return;
      }
      setIsAnimating(true);
      animatingRef.current = true;
      setTrackIndex(nextTrack);
      trackIndexRef.current = nextTrack;
    },
    [reduceMotion, slideCount],
  );

  const goNext = useCallback(() => {
    if (!carousel || slideCount < 2) return;
    const from = trackIndexRef.current;
    // Advance one step; may land on clone at slideCount
    const base = from >= slideCount ? 0 : from;
    moveTrackTo(base + 1);
  }, [carousel, slideCount, moveTrackTo]);

  const goPrev = useCallback(() => {
    if (!carousel || slideCount < 2) return;
    const from = trackIndexRef.current >= slideCount ? 0 : trackIndexRef.current;
    if (from <= 0) {
      // Jump to clone instantly, then animate to last real slide
      if (animatingRef.current) return;
      if (reduceMotion) {
        moveTrackTo(slideCount - 1);
        return;
      }
      setInstantJump(true);
      setTrackIndex(slideCount);
      trackIndexRef.current = slideCount;
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setInstantJump(false);
          setIsAnimating(true);
          animatingRef.current = true;
          setTrackIndex(slideCount - 1);
          trackIndexRef.current = slideCount - 1;
        });
      });
      return;
    }
    moveTrackTo(from - 1);
  }, [carousel, slideCount, moveTrackTo, reduceMotion]);

  const goToIndex = useCallback(
    (target: number) => {
      if (!carousel || slideCount < 2 || animatingRef.current) return;
      const logical = ((target % slideCount) + slideCount) % slideCount;
      const from = trackIndexRef.current >= slideCount ? 0 : trackIndexRef.current;
      if (logical === from) return;
      if (logical > from) moveTrackTo(logical);
      else if (from === slideCount - 1 && logical === 0) moveTrackTo(slideCount);
      else moveTrackTo(logical);
    },
    [carousel, slideCount, moveTrackTo],
  );

  const onTrackTransitionEnd = (e: TransitionEvent<HTMLDivElement>) => {
    if (e.propertyName !== "transform") return;
    if (!animatingRef.current) return;

    let logical = trackIndexRef.current;
    if (logical >= slideCount) {
      setInstantJump(true);
      setTrackIndex(0);
      trackIndexRef.current = 0;
      logical = 0;
      requestAnimationFrame(() => {
        requestAnimationFrame(() => setInstantJump(false));
      });
    }

    setActiveIndex(((logical % slideCount) + slideCount) % slideCount);
    setIsAnimating(false);
    animatingRef.current = false;
  };

  // Autoplay — single timer, resets when activeIndex settles / unpause
  useEffect(() => {
    if (!carousel || slideCount < 2 || reduceMotion) return;
    if (paused || isAnimating) return;
    if (typeof document !== "undefined" && document.hidden) return;

    dwellTimerRef.current = window.setTimeout(() => {
      goNext();
    }, DWELL_MS);

    return () => {
      window.clearTimeout(dwellTimerRef.current);
    };
  }, [carousel, slideCount, reduceMotion, paused, isAnimating, activeIndex, goNext]);

  useEffect(() => {
    if (!carousel) return;
    const onVis = () => {
      if (document.hidden) setPaused(true);
      else setPaused(false);
    };
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, [carousel]);

  if (!carousel || slideCount < 2) {
    return (
      <section className="cs-poster" aria-label="Cohort registration posters">
        <div className="cs-poster-viewport">
          <PosterFitFrame frameRef={frameRef} scaleStyle={scaleStyle}>
            <div className="cs-poster-track is-reduced" style={{ transform: "translate3d(0, 0, 0)" }}>
              {cards.map((card) => (
                <div key={card.tone} className="cs-poster-slide is-active">
                  <PosterCard
                    card={card}
                    copy={copy}
                    tickerLoop={posterLoopForCard(card, tickerLoop)}
                    applyHref={h("/apply")}
                    qrSrc={qrSrc}
                  />
                </div>
              ))}
            </div>
          </PosterFitFrame>
        </div>
      </section>
    );
  }

  return (
    <section className="cs-poster" aria-label="Cohort registration posters">
      <div
        className="cs-poster-viewport"
        onPointerEnter={() => setPaused(true)}
        onPointerLeave={() => setPaused(false)}
        onFocusCapture={() => setPaused(true)}
        onBlurCapture={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node)) setPaused(false);
        }}
      >
        <PosterFitFrame frameRef={frameRef} scaleStyle={scaleStyle}>
          <div
            className={`cs-poster-track${instantJump ? " is-instant" : ""}${reduceMotion ? " is-reduced" : ""}`}
            style={{ transform: `translate3d(-${trackIndex * POSTER_W}px, 0, 0)` }}
            onTransitionEnd={onTrackTransitionEnd}
          >
            {trackSlides.map((card, i) => {
              const logical = i % slideCount;
              const showing =
                trackIndex === i || (trackIndex >= slideCount && i === slideCount) || (trackIndex === 0 && i === 0);
              const isActive = logical === activeIndex && showing;
              return (
                <div
                  key={`${card.tone}-${i}`}
                  className={`cs-poster-slide${isActive ? " is-active" : ""}`}
                  aria-hidden={logical !== activeIndex}
                >
                  <PosterCard
                    card={card}
                    copy={copy}
                    tickerLoop={posterLoopForCard(card, tickerLoop)}
                    applyHref={h("/apply")}
                    qrSrc={qrSrc}
                  />
                </div>
              );
            })}
          </div>
        </PosterFitFrame>
      </div>
    </section>
  );
}

