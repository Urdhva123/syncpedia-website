"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { COURSES } from "@/data/courses";
import { applyForJobUrl, studentsUrl } from "@/lib/site";
import { SITE_NAV_LINKS } from "./siteNav";

const COURSE_PREVIEW = COURSES.slice(0, 6);

export function SiteHeader() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [coursesOpen, setCoursesOpen] = useState(false);
  const pathname = usePathname();
  const coursesRef = useRef<HTMLDivElement>(null);
  const studentLogin = studentsUrl("/login");
  const applyJob = applyForJobUrl();

  useEffect(() => {
    setCoursesOpen(false);
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    document.body.classList.toggle("menu-open", menuOpen);
    return () => document.body.classList.remove("menu-open");
  }, [menuOpen]);

  useEffect(() => {
    if (!coursesOpen) return;
    const onPointer = (e: MouseEvent | TouchEvent) => {
      if (!coursesRef.current?.contains(e.target as Node)) setCoursesOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setCoursesOpen(false);
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", onPointer);
    document.addEventListener("touchstart", onPointer, { passive: true });
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("touchstart", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [coursesOpen]);

  const closeAll = () => {
    setMenuOpen(false);
    setCoursesOpen(false);
  };

  return (
    <header className={`site-header${menuOpen ? " is-menu-open" : ""}`}>
      <Link className="brand" href="/" aria-label="Syncpedia home" onClick={closeAll}>
        <Image
          className="brand-lockup"
          src="/assets/brand/lockup-orange-dark.png"
          alt="Syncpedia"
          width={200}
          height={56}
          priority
        />
      </Link>
      <button
        className={`menu-toggle${menuOpen ? " is-open" : ""}`}
        type="button"
        aria-label={menuOpen ? "Close menu" : "Open menu"}
        aria-expanded={menuOpen}
        onClick={() => {
          setMenuOpen((v) => !v);
          setCoursesOpen(false);
        }}
      >
        <span />
        <span />
        <span />
      </button>
      <div className="nav-pill-wrap">
        <Image
          className="nav-scribble"
          src="/assets/nav-scribble.png"
          alt=""
          width={72}
          height={50}
          aria-hidden="true"
        />
        <nav className={`nav-pill${menuOpen ? " open" : ""}`} aria-label="Main navigation">
          <div className={`nav-item${coursesOpen ? " is-open" : ""}`} ref={coursesRef}>
            <button
              className="nav-trigger"
              type="button"
              aria-expanded={coursesOpen}
              aria-haspopup="true"
              onClick={() => setCoursesOpen((v) => !v)}
            >
              Courses
              <svg viewBox="0 0 12 8" aria-hidden="true">
                <path d="M1 1.5 6 6.5 11 1.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
              </svg>
            </button>
            <div className="nav-menu nav-menu-courses" role="menu">
              <Link className="nav-courses-all" href="/courses" role="menuitem" onClick={closeAll}>
                View all courses
              </Link>
              <div className="nav-courses-grid">
                {COURSE_PREVIEW.map((course) => (
                  <Link
                    key={course.slug}
                    href={`/courses/${course.slug}`}
                    className="nav-course-card"
                    role="menuitem"
                    onClick={closeAll}
                    prefetch
                  >
                    <strong>{course.title}</strong>
                    <p>
                      {course.blurb.slice(0, 72)}
                      {course.blurb.length > 72 ? "…" : ""}
                    </p>
                    <span>Learn More →</span>
                  </Link>
                ))}
              </div>
            </div>
          </div>

          {SITE_NAV_LINKS.filter((l) => l.label !== "Courses").map((link) => {
            const active = pathname === link.href || pathname.startsWith(`${link.href}/`);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={active ? "active" : undefined}
                onClick={closeAll}
              >
                {link.label}
              </Link>
            );
          })}

          <div className="nav-mobile-actions">
            <a className="button header-login" href={studentLogin} onClick={closeAll}>
              Log In
            </a>
            <Link className="button header-mentor" href="/mentor-apply" onClick={closeAll}>
              Join as Mentor
            </Link>
            <a className="button button-dark header-cta" href={applyJob} onClick={closeAll}>
              Apply for Job
            </a>
          </div>
        </nav>
      </div>
      <div className="header-actions">
        <a className="button header-login" href={studentLogin}>
          Log In
        </a>
        <Link className="button header-mentor" href="/mentor-apply">
          Join as Mentor
        </Link>
        <a className="button button-dark header-cta" href={applyJob}>
          Apply for Job
        </a>
      </div>
    </header>
  );
}
