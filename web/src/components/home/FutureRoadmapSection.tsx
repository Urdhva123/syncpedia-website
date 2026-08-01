"use client";

import Image from "next/image";
import { useId, useState, useCallback, useEffect } from "react";
import { GoogleSignInButton } from "@/components/auth/GoogleSignInButton";
import { ROADMAP_SUGGESTIONS } from "@/data/roadmaps";
import { goPortal, studentsUrl } from "@/lib/site";
import { readStudentSession, writeStudentSession } from "@/lib/session";

function roadmapNextPath(query: string) {
  const q = query.trim();
  const params = new URLSearchParams({ panel: "roadmap-panel" });
  if (q) params.set("q", q);
  return `/students/dashboard?${params.toString()}`;
}

function roadmapUrl(query: string) {
  return studentsUrl(roadmapNextPath(query).replace(/^\/students/, "") || "/dashboard");
}

export function FutureRoadmapSection() {
  const titleId = useId();
  const [query, setQuery] = useState("");
  const [loginOpen, setLoginOpen] = useState(false);
  const [pendingQuery, setPendingQuery] = useState("");

  const goBuild = useCallback((q: string) => {
    const session = readStudentSession();
    if (session) {
      goPortal(roadmapUrl(q));
      return;
    }
    setPendingQuery(q);
    setLoginOpen(true);
  }, []);

  useEffect(() => {
    if (!loginOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLoginOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [loginOpen]);

  return (
    <section className="section future-roadmap-section" id="future-roadmap" aria-labelledby={titleId}>
      <div className="future-roadmap-bg" aria-hidden="true" />
      <div className="future-roadmap-inner">
        <div className="future-roadmap-copy reveal visible">
          <p className="script-label">
            <Image className="label-star-img" src="/assets/doodle-star.png" alt="" width={22} height={22} />
            Your future map
          </p>
          <h2 id={titleId}>Create your future roadmap</h2>
          <p>
            Search the role you want. We map Syncpedia courses, certifications, daily practice, career
            packages from intern to senior — and real jobs waiting on your student dashboard.
          </p>

          <form
            className="future-roadmap-search"
            onSubmit={(e) => {
              e.preventDefault();
              goBuild(query);
            }}
          >
            <label className="sr-only" htmlFor="future-roadmap-q">
              What do you want to become?
            </label>
            <input
              id="future-roadmap-q"
              type="search"
              placeholder="e.g. Full-stack developer, AI engineer, UI/UX…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              autoComplete="off"
            />
            <button type="submit" className="button button-orange">
              Build my roadmap
            </button>
          </form>

          <div className="future-roadmap-chips" aria-label="Popular paths">
            {ROADMAP_SUGGESTIONS.map((s) => (
              <button
                key={s}
                type="button"
                className="future-roadmap-chip"
                onClick={() => {
                  setQuery(s);
                  goBuild(s);
                }}
              >
                {s}
              </button>
            ))}
          </div>
        </div>

        <div className="future-roadmap-preview reveal visible" aria-hidden="true">
          <div className="fr-path">
            <div className="fr-node fr-node-1">
              <span className="fr-pin" />
              <strong>Step 1</strong>
              <span>Courses matched to you</span>
            </div>
            <div className="fr-line" />
            <div className="fr-node fr-node-2">
              <span className="fr-pin" />
              <strong>Step 2</strong>
              <span>Certs · daily tasks</span>
            </div>
            <div className="fr-line" />
            <div className="fr-node fr-node-3">
              <span className="fr-pin" />
              <strong>Roles</strong>
              <span>Intern → senior packages</span>
            </div>
            <div className="fr-line" />
            <div className="fr-node fr-node-4">
              <span className="fr-pin" />
              <strong>Jobs</strong>
              <span>Live openings on your map</span>
            </div>
          </div>
        </div>
      </div>

      {loginOpen ? (
        <div className="roadmap-login-gate" role="dialog" aria-modal="true" aria-labelledby="roadmap-login-title">
          <button
            type="button"
            className="roadmap-login-scrim"
            aria-label="Close"
            onClick={() => setLoginOpen(false)}
          />
          <div className="roadmap-login-dialog">
            <button type="button" className="roadmap-login-close" aria-label="Close" onClick={() => setLoginOpen(false)}>
              ×
            </button>
            <p className="script-label">Student dashboard</p>
            <h2 id="roadmap-login-title">Sign in to build your roadmap</h2>
            <p className="roadmap-login-sub">
              {pendingQuery
                ? `We’ll open your roadmap for “${pendingQuery}” right after Google sign-in.`
                : "Gmail only. Your personal roadmap builder lives inside the student dashboard."}
            </p>
            <GoogleSignInButton
              configPath="/api/students/auth-config"
              authPath="/api/students/google"
              turnstileAction="student_google"
              onSuccess={(data) => {
                writeStudentSession({
                  name: String(data.name || String(data.email).split("@")[0]),
                  email: String(data.email),
                  phone: "",
                  token: String(data.token),
                  picture: String(data.picture || ""),
                  studentId: String(data.studentId || ""),
                  role: "student",
                  provider: "google",
                  createdAt: new Date().toISOString(),
                });
                setLoginOpen(false);
                goPortal(roadmapUrl(pendingQuery));
              }}
            />
            <p className="roadmap-login-alt">
              Prefer the full page?{" "}
              <a href={studentsUrl(`/login?next=${encodeURIComponent(roadmapNextPath(pendingQuery))}`)}>
                Open student login
              </a>
            </p>
          </div>
        </div>
      ) : null}
    </section>
  );
}
