"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { listCatalogCourses, type Course } from "@/data/courses";
import { MAJOR_PROGRAMS } from "@/data/major-programs";
import { applyForJobUrl } from "@/lib/site";
import { useHomePointerMotion } from "@/components/home/useHomePointerMotion";
import "@/styles/home-explore.css";
import "@/styles/home-motion.css";

const TAB_MS = 2200;

const CERT_COVERS: Record<string, string> = {
  "cybersecurity-ethical-hacking-pro": "/assets/home/certs/cybersecurity.png",
  "artificial-intelligence": "/assets/home/certs/ai.png",
  "data-analysis": "/assets/home/certs/data.png",
  "full-stack-web": "/assets/home/certs/fullstack.png",
};

const FIELD_LABEL: Record<string, string> = {
  AI: "AI",
  DATA: "Data Science",
  DEV: "Computer Science",
  SECURITY: "Cybersecurity",
  BUSINESS: "Business",
  CLOUD: "Cloud & IT",
  DESIGN: "Design",
  MARKETING: "Marketing",
  HARDWARE: "Hardware",
  SCIENCE: "Science",
};

const CAREER_TABS = ["AI", "DATA", "DEV", "SECURITY", "BUSINESS", "CLOUD", "DESIGN"] as const;

function enrolledCount(course: Course) {
  return Number((course.enrolled.match(/\d+/) || ["0"])[0]);
}

function kindLabel(course: Course) {
  if (course.isMajor) return "Professional Certificate";
  if (course.level.toLowerCase().includes("beginner")) return "Course";
  return "Specialization";
}

function fieldLabel(field: string) {
  return FIELD_LABEL[field] || field;
}

function CompactCard({ course }: { course: Course }) {
  return (
    <span className="hex-tilt hex-pick" data-tilt>
      <Link className="hex-compact" href={`/courses/${course.slug}`}>
        <span className="hex-compact-thumb">
          <Image src={course.photo} alt="" width={88} height={88} />
        </span>
        <span className="hex-compact-body">
          <span className="hex-compact-meta">{course.author || "Syncpedia"}</span>
          <strong>{course.title}</strong>
          <span className="hex-compact-kind">{kindLabel(course)}</span>
        </span>
      </Link>
    </span>
  );
}

function GoalCard({
  href,
  external,
  tone,
  tag,
  title,
  body,
  icon,
}: {
  href: string;
  external?: boolean;
  tone: "start" | "switch" | "grow" | "explore";
  tag: string;
  title: string;
  body: string;
  icon: ReactNode;
}) {
  const inner = (
    <>
      <span className="hex-goal-icon" aria-hidden="true">
        {icon}
      </span>
      <span className="hex-goal-copy">
        <small>{tag}</small>
        <strong>{title}</strong>
        <span>{body}</span>
      </span>
      <span className="hex-goal-go">
        Continue
        <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <path
            d="M3.5 8h9M8.5 4.5 12.5 8 8.5 11.5"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
    </>
  );
  const className = `hex-goal hex-goal-${tone}`;
  return (
    <span className="hex-tilt hex-lift" data-tilt>
      {external ? (
        <a className={className} href={href}>
          {inner}
        </a>
      ) : (
        <Link className={className} href={href}>
          {inner}
        </Link>
      )}
    </span>
  );
}

function PromoCarousel({
  fromPrice,
  thumbs,
}: {
  fromPrice: string;
  thumbs: Course[];
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const count = 3;

  const go = (next: number) => {
    const track = trackRef.current;
    if (!track) return;
    const i = (next + count) % count;
    const slide = track.children[i] as HTMLElement | undefined;
    if (!slide) return;
    track.scrollTo({ left: slide.offsetLeft, behavior: "smooth" });
    setIndex(i);
  };

  const onScroll = () => {
    const track = trackRef.current;
    if (!track) return;
    const slides = Array.from(track.children) as HTMLElement[];
    let best = 0;
    let dist = Infinity;
    slides.forEach((slide, i) => {
      const d = Math.abs(slide.offsetLeft - track.scrollLeft);
      if (d < dist) {
        dist = d;
        best = i;
      }
    });
    setIndex(best);
  };

  return (
    <section className="hex-block hex-promo-carousel" aria-label="Featured programs">
      <button
        type="button"
        className="hex-promo-nav is-prev"
        aria-label="Previous banner"
        onClick={() => go(index - 1)}
      >
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M14.5 5.5 8 12l6.5 6.5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      <button
        type="button"
        className="hex-promo-nav is-next"
        aria-label="Next banner"
        onClick={() => go(index + 1)}
      >
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M9.5 5.5 16 12l-6.5 6.5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      <div className="hex-promo-track" ref={trackRef} onScroll={onScroll}>
        <span className="hex-promo-slide hex-tilt hex-lift" data-tilt>
          <article className="hex-promo hex-promo-career">
            <div className="hex-promo-copy">
              <p className="hex-kicker">Job-ready learning</p>
              <h2>
                Build skills that <span className="hex-mark">get you hired</span>
              </h2>
              <p>
                Live classes, mentor reviews, and career support — start with our hybrid cybersecurity
                path from <strong>{fromPrice}</strong>.
              </p>
              <Link className="button button-orange" href="/courses/cybersecurity-ethical-hacking-pro">
                Get started
              </Link>
            </div>
            <div className="hex-promo-art" aria-hidden="true">
              {thumbs.slice(0, 3).map((c) => (
                <span key={c.slug} className="hex-float-card">
                  <Image src={c.photo} alt="" width={72} height={72} />
                </span>
              ))}
            </div>
          </article>
        </span>

        <span className="hex-promo-slide hex-tilt hex-lift" data-tilt>
          <article className="hex-promo hex-promo-campus">
            <div className="hex-promo-copy">
              <p className="hex-kicker">For campuses</p>
              <h2>
                CyberSync for <span className="hex-mark">colleges</span>
              </h2>
              <p>
                Monthly challenges, leaderboards, and scholarships for students across{" "}
                <span className="hex-mark">Telangana and Andhra Pradesh</span>.
              </p>
              <Link className="button button-dark" href="/cyber">
                Learn more
              </Link>
            </div>
            <div className="hex-promo-photo">
              <Image
                src="/assets/cybersync/path2/team.webp"
                alt="Students collaborating in a CyberSync cohort"
                fill
                sizes="(max-width: 900px) 100vw, 50vw"
              />
            </div>
          </article>
        </span>

        <span className="hex-promo-slide hex-tilt hex-lift" data-tilt>
          <article className="hex-promo hex-promo-advance">
            <div className="hex-promo-copy">
              <p className="hex-kicker">For learners</p>
              <h2>
                Start, switch, or advance your <span className="hex-mark">career</span>
              </h2>
              <p>Grow with live courses, mentor review, and job-ready pathways from Syncpedia.</p>
              <Link className="button button-orange" href={applyForJobUrl()}>
                Join for free
              </Link>
            </div>
            <div className="hex-promo-portrait" aria-hidden="true">
              <span className="hex-promo-ring">
                <Image
                  src="/assets/students/12-kunnuru-druthi-lady-student.png"
                  alt=""
                  width={230}
                  height={230}
                />
              </span>
            </div>
          </article>
        </span>
      </div>

      <div className="hex-promo-dots" role="tablist" aria-label="Banner slides">
        {Array.from({ length: count }, (_, i) => (
          <button
            key={i}
            type="button"
            role="tab"
            aria-selected={index === i}
            aria-label={`Show banner ${i + 1}`}
            className={index === i ? "is-active" : undefined}
            onClick={() => go(i)}
          />
        ))}
      </div>
    </section>
  );
}

function FeatureCard({
  course,
  index,
}: {
  course: Course;
  index: number;
}) {
  return (
    <span className="hex-tilt hex-lift" data-tilt>
      <Link
        className="hex-feature"
        href={`/courses/${course.slug}`}
        style={{ animationDelay: `${index * 90}ms` }}
      >
        <span className="hex-feature-media">
          <Image src={course.photo} alt="" fill sizes="(max-width: 760px) 100vw, 33vw" />
        </span>
        <span className="hex-feature-copy">
          <span className="hex-feature-brand">Syncpedia</span>
          <strong>{course.title}</strong>
          <span className="hex-feature-kind">{kindLabel(course)}</span>
        </span>
      </Link>
    </span>
  );
}

export function HomeExploreCatalog() {
  const catalog = useMemo(() => listCatalogCourses(), []);
  const program = MAJOR_PROGRAMS[0];
  const fromPrice = program?.curricula.find((c) => c.id === "foundation")?.salePrice || program?.salePrice || "₹35,999";

  const popular = useMemo(
    () => [...catalog].sort((a, b) => enrolledCount(b) - enrolledCount(a)).slice(0, 6),
    [catalog],
  );

  const tabs = useMemo(
    () => CAREER_TABS.filter((f) => catalog.some((c) => c.field === f)),
    [catalog],
  );
  const defaultTab = tabs[0] || "AI";
  const [tab, setTab] = useState(defaultTab);
  const [pinned, setPinned] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const careerRef = useRef<HTMLElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const tabsRef = useRef(tabs);
  const pinnedRef = useRef(pinned);
  tabsRef.current = tabs;
  pinnedRef.current = pinned;

  useHomePointerMotion(rootRef, !reducedMotion);

  const selectField = (field: string) => {
    setTab(field);
    setPinned(true);
    careerRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const pinTab = (field: string) => {
    setTab(field);
    setPinned(true);
  };

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const apply = () => setReducedMotion(mq.matches);
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, []);

  useEffect(() => {
    if (reducedMotion || pinned) return;
    const id = window.setInterval(() => {
      const list = tabsRef.current as readonly string[];
      if (!list.length) return;
      setTab((current) => {
        const i = list.indexOf(current);
        return list[(i < 0 ? 0 : i + 1) % list.length]!;
      });
    }, TAB_MS);
    return () => window.clearInterval(id);
  }, [reducedMotion, pinned]);

  useEffect(() => {
    const onDown = (event: PointerEvent) => {
      if (!pinnedRef.current) return;
      const el =
        event.target instanceof Element
          ? event.target
          : (event.target as Node | null)?.parentElement;
      if (el?.closest(".hex-pill, .hex-feature")) return;
      setPinned(false);
      setTab(tabsRef.current[0] || "AI");
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, []);

  const careerCourses = useMemo(() => {
    const inField = catalog.filter((c) => c.field === tab);
    return [...inField].sort((a, b) => enrolledCount(b) - enrolledCount(a)).slice(0, 3);
  }, [catalog, tab]);

  const categories = useMemo(
    () => Array.from(new Set(catalog.map((c) => c.field))),
    [catalog],
  );

  const certificates = useMemo(() => {
    const slugs = [
      "cybersecurity-ethical-hacking-pro",
      "artificial-intelligence",
      "data-analysis",
      "full-stack-web",
    ];
    return slugs
      .map((slug) => catalog.find((c) => c.slug === slug))
      .filter((c): c is Course => Boolean(c));
  }, [catalog]);

  const trending = popular.slice(0, 3);
  const beginners = useMemo(
    () => catalog.filter((c) => c.level.toLowerCase().includes("beginner")).slice(0, 3),
    [catalog],
  );
  const partners = useMemo(() => {
    const slugs = ["aws", "salesforce", "cloud-computing"];
    return slugs
      .map((slug) => catalog.find((c) => c.slug === slug))
      .filter((c): c is Course => Boolean(c));
  }, [catalog]);

  const pillFields = Array.from(new Set([...tabs, tab]));

  return (
    <div className="home-explore" id="explore" ref={rootRef}>
      <PromoCarousel fromPrice={fromPrice} thumbs={popular} />

      <section className="hex-block" aria-labelledby="hex-popular-title">
        <div className="hex-heading">
          <div>
            <p className="hex-kicker">New and popular</p>
            <h2 id="hex-popular-title">
              <span className="hex-mark">Most popular</span>
            </h2>
          </div>
          <Link className="hex-text-link" href="/courses">
            View all
          </Link>
        </div>
        <div className="hex-compact-grid hex-soft-panel">
          {popular.map((c) => (
            <CompactCard key={c.slug} course={c} />
          ))}
        </div>
      </section>

      <section
        className={`hex-block hex-career${pinned ? " is-paused" : ""}`}
        id="hex-career"
        ref={careerRef}
        aria-labelledby="hex-career-title"
      >
        <div className="hex-heading">
          <div>
            <p className="hex-kicker">
              <span className="hex-live-dot" aria-hidden="true" />
              Career pathways
            </p>
            <h2 id="hex-career-title">
              Get job-ready for an <span className="hex-mark">in-demand career</span>
            </h2>
            <p>
              Pick a field. Open a Syncpedia program built with{" "}
              <span className="hex-mark">live labs</span> and mentor review.
            </p>
          </div>
        </div>
        <div className="hex-pills" role="tablist" aria-label="Career fields">
          {pillFields.map((f) => (
            <button
              key={f}
              type="button"
              role="tab"
              aria-selected={tab === f}
              className={`hex-pill${tab === f ? " is-active" : ""}`}
              onClick={() => pinTab(f)}
            >
              {fieldLabel(f)}
            </button>
          ))}
        </div>
        <div className="hex-feature-grid" key={tab} aria-live="polite">
          {careerCourses.map((c, i) => (
            <FeatureCard key={c.slug} course={c} index={i} />
          ))}
        </div>
      </section>

      <section className="hex-block hex-actions" aria-label="Quick starts">
        <span className="hex-tilt hex-lift" data-tilt>
          <Link className="hex-action hex-action-career" href={applyForJobUrl()}>
            <span className="hex-action-copy">
              <strong>Launch a new career</strong>
              <span>Apply with mentor support</span>
            </span>
            <span className="hex-action-icon" aria-hidden="true">
              <svg viewBox="0 0 48 48" fill="none">
                <path d="M10 38c8-2 14-8 16-16 2 8 8 14 16 16-8 2-14 8-16 16-2-8-8-14-16-16Z" fill="currentColor" opacity=".18"/>
                <path d="M29.5 8.5c6.2 2.4 10.4 8.8 8.6 15.2-1.2 4.2-6.8 9.2-12.4 12.4-5.6 3.2-11.2 4.2-14.2 2.2-3-2-2.6-7.8.6-13.6C15.4 18.9 20.8 12.5 29.5 8.5Z" fill="currentColor"/>
                <path d="M18 30.5c-3.2 3.6-7.6 5.8-10.8 5.2 1.4-3.4 4.8-6.4 8.4-8.2 1.2 1.4 2 2.2 2.4 3Z" fill="currentColor" opacity=".45"/>
                <circle cx="30.5" cy="17.5" r="3.2" fill="#fff"/>
              </svg>
            </span>
          </Link>
        </span>
        <span className="hex-tilt hex-lift" data-tilt>
          <Link className="hex-action hex-action-learn" href="/courses">
            <span className="hex-action-copy">
              <strong>Beginner courses</strong>
              <span>Start with a clear first path</span>
            </span>
            <span className="hex-action-icon" aria-hidden="true">
              <svg viewBox="0 0 48 48" fill="none">
                <path d="M8 14.5 24 8l16 6.5v19L24 40 8 33.5v-19Z" fill="currentColor" opacity=".16"/>
                <path d="M24 10 10 16v16l14 6V10Z" fill="currentColor"/>
                <path d="M24 10v28l14-6V16L24 10Z" fill="currentColor" opacity=".55"/>
                <path d="M16 20.5h6M16 25h8" stroke="#fff" strokeWidth="2" strokeLinecap="round"/>
              </svg>
            </span>
          </Link>
        </span>
        <span className="hex-tilt hex-lift" data-tilt>
          <Link className="hex-action hex-action-cert" href="/courses/cybersecurity-ethical-hacking-pro">
            <span className="hex-action-copy">
              <strong>Earn a certificate</strong>
              <span>Shareable proof of skill</span>
            </span>
            <span className="hex-action-icon" aria-hidden="true">
              <svg viewBox="0 0 48 48" fill="none">
                <rect x="11" y="8" width="26" height="20" rx="3" fill="currentColor"/>
                <path d="M16 32h16l-3 8-5-3-5 3 3-8Z" fill="currentColor" opacity=".7"/>
                <circle cx="24" cy="18" r="6" fill="#fff"/>
                <path d="M24 14.5 25.4 17l2.8.3-2.1 2.1.6 2.8L24 20.8l-2.7 1.4.6-2.8-2.1-2.1 2.8-.3L24 14.5Z" fill="currentColor"/>
              </svg>
            </span>
          </Link>
        </span>
      </section>

      <section className="hex-block" aria-labelledby="hex-cats-title">
        <div className="hex-heading">
          <div>
            <p className="hex-kicker">Browse by subject</p>
            <h2 id="hex-cats-title">
              Explore <span className="hex-mark">categories</span>
            </h2>
          </div>
        </div>
        <div className="hex-chips">
          {categories.map((f) => (
            <button key={f} type="button" className="hex-chip" onClick={() => selectField(f)}>
              {fieldLabel(f)}
            </button>
          ))}
        </div>
      </section>

      <section className="hex-block hex-certs" aria-labelledby="hex-certs-title">
        <div className="hex-heading hex-heading-light">
          <div>
            <p className="hex-kicker">Syncpedia Career Certificates</p>
            <h2 id="hex-certs-title">
              Learn <span className="hex-mark">job-ready skills</span> from industry mentors
            </h2>
          </div>
          <Link className="hex-text-link hex-text-link-light" href="/courses">
            See all programs
          </Link>
        </div>
        <div className="hex-cert-grid">
          {certificates.map((c) => (
            <span className="hex-tilt hex-lift" data-tilt key={c.slug}>
              <Link className="hex-cert" href={`/courses/${c.slug}`}>
                <span className="hex-cert-media">
                  <Image src={CERT_COVERS[c.slug] || c.photo} alt="" fill sizes="(max-width: 760px) 100vw, 25vw" />
                </span>
                <span className="hex-cert-copy">
                  <span>{kindLabel(c)}</span>
                  <strong>{c.title}</strong>
                </span>
              </Link>
            </span>
          ))}
        </div>
      </section>

      <section className="hex-block hex-triples" aria-label="Trending catalog">
        <div className="hex-triple hex-soft-panel">
          <h3>
            <Link href="/courses">Trending now</Link>
          </h3>
          {trending.map((c) => (
            <CompactCard key={c.slug} course={c} />
          ))}
        </div>
        <div className="hex-triple hex-soft-panel">
          <h3>
            <Link href="/courses">Beginner paths</Link>
          </h3>
          {beginners.map((c) => (
            <CompactCard key={c.slug} course={c} />
          ))}
        </div>
        <div className="hex-triple hex-soft-panel">
          <h3>
            <Link href="/courses">Industry-aligned</Link>
          </h3>
          {partners.map((c) => (
            <CompactCard key={c.slug} course={c} />
          ))}
        </div>
      </section>

      <section className="hex-block" aria-labelledby="hex-goals-title">
        <div className="hex-heading">
          <div>
            <p className="hex-kicker">Start with your goal</p>
            <h2 id="hex-goals-title">
              What brings you to Syncpedia <span className="hex-mark">today</span>?
            </h2>
            <p>Pick the path that matches where you are. Each card opens the matching next step.</p>
          </div>
        </div>
        <div className="hex-goals">
          <GoalCard
            href={applyForJobUrl()}
            external
            tone="start"
            tag="Jobs"
            title="Start my career"
            body="Apply for roles with a built portfolio"
            icon={
              <svg viewBox="0 0 48 48" fill="none">
                <circle cx="24" cy="24" r="18" fill="currentColor" opacity=".14" />
                <path
                  d="M24 6c6.5 7.5 8.8 15.2 8.8 21.2 0 4.6-2.6 8.3-8.8 8.3s-8.8-3.7-8.8-8.3C15.2 21.2 17.5 13.5 24 6Z"
                  fill="currentColor"
                />
                <circle cx="24" cy="18" r="3.2" fill="#fff" />
                <path d="M16.5 32.5c-4 2.4-7 6.4-7.4 9.2 4.4.2 8.6-2 11.2-5.4" fill="currentColor" opacity=".55" />
                <path d="M31.5 32.5c4 2.4 7 6.4 7.4 9.2-4.4.2-8.6-2-11.2-5.4" fill="currentColor" opacity=".55" />
                <path d="M22 38h4l-2 6-2-6Z" fill="currentColor" opacity=".4" />
              </svg>
            }
          />
          <GoalCard
            href="/courses/cybersecurity-ethical-hacking-pro"
            tone="switch"
            tag="Switch"
            title="Change my career"
            body="Switch into cybersecurity or tech"
            icon={
              <svg viewBox="0 0 48 48" fill="none">
                <circle cx="24" cy="24" r="18" fill="currentColor" opacity=".14" />
                <path
                  d="M16 18a8 8 0 0 1 13.5-5.8"
                  stroke="currentColor"
                  strokeWidth="3"
                  strokeLinecap="round"
                />
                <path d="M28 9.5h5.5V15" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                <path
                  d="M32 30a8 8 0 0 1-13.5 5.8"
                  stroke="currentColor"
                  strokeWidth="3"
                  strokeLinecap="round"
                />
                <path d="M20 38.5H14.5V33" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                <path
                  d="M24 17.5c2.4 0 4 1.5 4 3.4 0 2.6-2.4 4-4 5.6-1.6-1.6-4-3-4-5.6 0-1.9 1.6-3.4 4-3.4Z"
                  fill="currentColor"
                />
                <rect x="20" y="27.2" width="8" height="3.4" rx="1.7" fill="currentColor" opacity=".7" />
              </svg>
            }
          />
          <GoalCard
            href="/courses"
            tone="grow"
            tag="Upskill"
            title="Grow in my current role"
            body="Upskill with live, practical courses"
            icon={
              <svg viewBox="0 0 48 48" fill="none">
                <circle cx="24" cy="24" r="18" fill="currentColor" opacity=".14" />
                <rect x="10" y="28" width="8" height="12" rx="2" fill="currentColor" opacity=".45" />
                <rect x="20" y="20" width="8" height="20" rx="2" fill="currentColor" opacity=".7" />
                <rect x="30" y="12" width="8" height="28" rx="2" fill="currentColor" />
                <path d="M34 12c5-7 10-6.5 10-6.5-1.5 6.5-6.2 7.2-10 6.5Z" fill="currentColor" opacity=".55" />
                <path d="M34 12c-1.2-5 1.4-9 1.4-9 3.4 2.8 3.6 7.4 2 9" fill="currentColor" opacity=".35" />
              </svg>
            }
          />
          <GoalCard
            href="/blogs"
            tone="explore"
            tag="Stories"
            title="Explore outside of work"
            body="Stories, trends, and new ideas"
            icon={
              <svg viewBox="0 0 48 48" fill="none">
                <circle cx="24" cy="24" r="18" fill="currentColor" opacity=".14" />
                <path d="M10 16.5c4.2-1.6 8.2-1.2 12 .8v18c-4-2.4-8.2-2.8-12-1.2v-17.6Z" fill="currentColor" />
                <path d="M38 16.5c-4.2-1.6-8.2-1.2-12 .8v18c4-2.4 8.2-2.8 12-1.2v-17.6Z" fill="currentColor" opacity=".62" />
                <path d="M24 17.5v17.8" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" opacity=".7" />
                <path d="M34.5 9.5 36 13l3.5 1.2-3.5 1.2-1.5 3.5-1.5-3.5-3.5-1.2L33 13l1.5-3.5Z" fill="currentColor" />
              </svg>
            }
          />
        </div>
      </section>
    </div>
  );
}
