"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { CyberGoogleAds } from "@/components/cybersync/CyberGoogleAds";
import { cyberHref } from "@/lib/cybersync/paths";
import { BRAND_LOGOS } from "@/lib/brand-logos";

type NavItem = {
  label: string;
  path: string;
  children?: { label: string; path: string }[];
};

/**
 * Northumbria-style main menu.
 * Apply opens a light dropdown panel on hover/click — same pattern as
 * https://london.northumbria.ac.uk/ (Study / Apply / … sub-menus).
 */
const NAV: NavItem[] = [
  {
    label: "Study",
    path: "/cohort",
    children: [
      { label: "Open cohorts", path: "/cohort" },
      { label: "Curriculum", path: "/curriculum" },
      { label: "Challenge exam", path: "/challenge" },
      { label: "How it works", path: "/how-it-works" },
      { label: "Campus codes", path: "/campus" },
    ],
  },
  {
    label: "Colleges",
    path: "/colleges",
    children: [
      { label: "College ranks", path: "/colleges" },
      { label: "Partner with us", path: "/colleges/partner" },
      { label: "Teams", path: "/teams" },
    ],
  },
  {
    label: "Apply",
    path: "/apply",
    children: [
      { label: "How to apply", path: "/apply" },
      { label: "Entry / challenge", path: "/challenge" },
      { label: "Scholarships", path: "/cohort" },
      { label: "How it works", path: "/how-it-works" },
      { label: "Student dashboard", path: "/dashboard" },
      { label: "FAQs", path: "/how-it-works" },
    ],
  },
  {
    label: "Leaderboard",
    path: "/leaderboard",
    children: [
      { label: "Student leaderboard", path: "/leaderboard" },
      { label: "College ranks", path: "/colleges" },
      { label: "Teams", path: "/teams" },
    ],
  },
];

function isDesktop() {
  return typeof window !== "undefined" && window.matchMedia("(min-width: 901px)").matches;
}

export function CyberShell({ base = "/cyber", children }: { base?: string; children: ReactNode }) {
  const pathname = usePathname() || "";
  const [menuOpen, setMenuOpen] = useState(false);
  const [openDrop, setOpenDrop] = useState<string | null>(null);
  const [mobileSub, setMobileSub] = useState<string | null>(null);
  const navRef = useRef<HTMLElement>(null);
  const href = (p: string) => cyberHref(p === "/" ? "/" : p, base);
  const applyHref = href("/apply");
  const challengeHref = href("/challenge");

  useEffect(() => {
    const prev = document.documentElement.style.overflow;
    document.documentElement.style.overflow = menuOpen ? "hidden" : "";
    return () => {
      document.documentElement.style.overflow = prev;
    };
  }, [menuOpen]);

  useEffect(() => {
    setMenuOpen(false);
    setOpenDrop(null);
    setMobileSub(null);
  }, [pathname]);

  useEffect(() => {
    function onDoc(e: MouseEvent) {
      if (!navRef.current?.contains(e.target as Node)) setOpenDrop(null);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setOpenDrop(null);
        setMenuOpen(false);
        setMobileSub(null);
      }
    }
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  function closeAll() {
    setMenuOpen(false);
    setOpenDrop(null);
    setMobileSub(null);
  }

  function isActive(path: string) {
    if (path === "/") return pathname === "/" || pathname === "/cyber";
    return pathname.includes(path);
  }

  return (
    <div className="cs-root cs-theme-nu">
      <CyberGoogleAds />

      <div className="cs-nu-topbar">
        <div className="cs-nu-topbar-inner">
          <a className="cs-nu-topbar-link" href="mailto:support@syncpedia.in">
            support@syncpedia.in
          </a>
          <div className="cs-nu-topbar-right">
            <Link className="cs-nu-topbar-link" href={href("/how-it-works")} onClick={closeAll}>
              How it works
            </Link>
            <Link className="cs-nu-topbar-search" href={href("/colleges")} onClick={closeAll}>
              Search
            </Link>
          </div>
        </div>
      </div>

      <header className={`cs-nu-header${menuOpen ? " is-menu-open" : ""}`}>
        <div className="cs-nu-bar">
          <Link className="cs-brand" href={href("/")} aria-label="Syncpedia CyberSync home" onClick={closeAll}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={BRAND_LOGOS.lockupMono}
              alt="Syncpedia"
              width={200}
              height={56}
              className="cs-brand-lockup"
              decoding="async"
            />
          </Link>

          <nav ref={navRef} className={`cs-nu-main-menu${menuOpen ? " open" : ""}`} aria-label="CyberSync">
            {mobileSub ? (
              <div className="cs-nu-mobile-sub">
                <button type="button" className="cs-nu-back" onClick={() => setMobileSub(null)}>
                  ‹ Back
                </button>
                <p className="cs-nu-mobile-sub-title">{mobileSub}</p>
                {(NAV.find((n) => n.label === mobileSub)?.children || []).map((c) => (
                  <Link key={c.path + c.label} href={href(c.path)} onClick={closeAll}>
                    {c.label}
                  </Link>
                ))}
              </div>
            ) : (
              <>
                {NAV.map((item) => {
                  const open = openDrop === item.label;
                  const active = isActive(item.path);
                  const hasKids = Boolean(item.children?.length);
                  return (
                    <div
                      key={item.label}
                      className={`cs-nu-item${open ? " is-open" : ""}${active ? " is-active" : ""}${
                        item.label === "Apply" ? " is-apply" : ""
                      }`}
                      onMouseEnter={() => {
                        if (isDesktop() && hasKids) setOpenDrop(item.label);
                      }}
                      onMouseLeave={() => {
                        if (isDesktop()) setOpenDrop((cur) => (cur === item.label ? null : cur));
                      }}
                    >
                      {hasKids ? (
                        <button
                          type="button"
                          className="cs-nu-item-trigger"
                          aria-expanded={open}
                          aria-haspopup="true"
                          onClick={() => {
                            if (!isDesktop()) {
                              setMobileSub(item.label);
                              return;
                            }
                            setOpenDrop((cur) => (cur === item.label ? null : item.label));
                          }}
                        >
                          {item.label}
                        </button>
                      ) : (
                        <Link href={href(item.path)} className="cs-nu-item-trigger" onClick={closeAll}>
                          {item.label}
                        </Link>
                      )}

                      {hasKids ? (
                        <ul className={`cs-nu-dropdown${open ? " is-open" : ""}`} role="menu">
                          {item.children!.map((c) => (
                            <li key={c.path + c.label} role="none">
                              <Link role="menuitem" href={href(c.path)} onClick={closeAll}>
                                {c.label}
                              </Link>
                            </li>
                          ))}
                        </ul>
                      ) : null}
                    </div>
                  );
                })}

                <div className="cs-nav-mobile-actions">
                  <Link className="cs-btn cs-action-mentor" href={challengeHref} onClick={closeAll}>
                    Find challenge
                  </Link>
                  <Link className="cs-btn cs-action-cta" href={applyHref} onClick={closeAll}>
                    Apply <span aria-hidden="true">›</span>
                  </Link>
                </div>
              </>
            )}
          </nav>

          <div className="cs-nu-header-ctas">
            <Link className="cs-btn cs-action-mentor" href={challengeHref}>
              Find challenge
            </Link>
            <Link className="cs-btn cs-action-cta" href={applyHref}>
              Apply <span aria-hidden="true">›</span>
            </Link>
          </div>

          <button
            className={`cs-menu-toggle${menuOpen ? " is-open" : ""}`}
            type="button"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
            onClick={() => {
              setMenuOpen((v) => !v);
              setMobileSub(null);
              setOpenDrop(null);
            }}
          >
            <span />
            <span />
            <span />
          </button>
        </div>
      </header>

      <main>{children}</main>

      <footer className="cs-footer">
        <div className="cs-shell cs-footer-inner">
          <div className="cs-footer-brand">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={BRAND_LOGOS.lockupMono} alt="Syncpedia" width={180} height={52} decoding="async" />
          </div>
          <div className="cs-nu-footer-cols">
            <div>
              <strong>Study</strong>
              <Link href={href("/cohort")}>Cohort</Link>
              <Link href={href("/curriculum")}>Curriculum</Link>
              <Link href={href("/challenge")}>Challenge</Link>
            </div>
            <div>
              <strong>Apply</strong>
              <Link href={href("/apply")}>How to apply</Link>
              <Link href={href("/how-it-works")}>How it works</Link>
              <Link href={href("/dashboard")}>Dashboard</Link>
            </div>
            <div>
              <strong>About</strong>
              <Link href={href("/colleges")}>Colleges</Link>
              <Link href={href("/leaderboard")}>Leaderboard</Link>
              <Link href={href("/colleges/partner")}>Partner</Link>
            </div>
          </div>
          <p>
            Authorized educational security testing only. Scholarships apply to the matching monthly cohort.
            Internship selection is performance-based. No guaranteed employment claims.
          </p>
        </div>
        <p className="cs-footer-credit">**** provided by grootdigitals ****</p>
      </footer>
    </div>
  );
}
