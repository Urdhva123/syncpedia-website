"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { csFetch, getCsToken, useCyberBase } from "@/lib/cybersync/client";
import { cyberHref } from "@/lib/cybersync/paths";

export default function StudentDashboardPage() {
  const base = useCyberBase();
  const h = (p: string) => cyberHref(p, base);
  const [data, setData] = useState<any>(null);
  const [err, setErr] = useState("");

  useEffect(() => {
    if (!getCsToken()) {
      setErr("Please register for the challenge first.");
      return;
    }
    void csFetch("/api/cybersync/student/me")
      .then(setData)
      .catch((e) => setErr(e instanceof Error ? e.message : "Could not load"));
  }, []);

  if (err) {
    return (
      <section className="cs-section">
        <div className="cs-shell cs-empty">
          <strong>{err}</strong>
          <Link href={h("/challenge")}>Take the Challenge</Link>
        </div>
      </section>
    );
  }
  if (!data) {
    return (
      <section className="cs-section">
        <div className="cs-shell">Loading dashboard…</div>
      </section>
    );
  }

  const r = data.result;
  return (
    <section className="cs-section">
      <div className="cs-shell">
        <p className="cs-kicker">Student dashboard</p>
        <h2>{data.student.name}</h2>
        <p className="cs-sub">
          {data.student.collegeName} · {data.cycle.label}
        </p>
        <div className="cs-grid-3">
          <article className="cs-card">
            <h3>My score</h3>
            <p>
              <strong style={{ fontSize: "1.8rem", color: "var(--cs-ink)" }}>
                {r ? `${r.score}/${r.maxScore}` : "—"}
              </strong>
            </p>
          </article>
          <article className="cs-card">
            <h3>My rank</h3>
            <p>
              <strong style={{ fontSize: "1.8rem", color: "var(--cs-ink)" }}>
                {r?.individualRank ? `#${r.individualRank}` : "—"}
              </strong>
            </p>
          </article>
          <article className="cs-card">
            <h3>College rank</h3>
            <p>
              <strong style={{ fontSize: "1.8rem", color: "var(--cs-ink)" }}>
                {r?.collegeRank ? `#${r.collegeRank}` : "—"}
              </strong>
            </p>
          </article>
          <article className="cs-card">
            <h3>Scholarship</h3>
            <p>
              <strong style={{ fontSize: "1.8rem", color: "var(--cs-ink)" }}>{r?.scholarship || "—"}</strong>
            </p>
          </article>
          <article className="cs-card">
            <h3>Attempt</h3>
            <p>{data.attemptStatus}</p>
          </article>
          <article className="cs-card">
            <h3>Percentile</h3>
            <p>{r?.percentile ?? "—"}</p>
          </article>
        </div>
        <h3 style={{ marginTop: 24 }}>My college</h3>
        <p className="cs-sub">{data.student.collegeName}</p>
        <div className="cs-hero-ctas">
          <Link className="cs-btn cs-btn-ghost" href={h(`/colleges/${data.student.collegeSlug}`)}>
            College profile
          </Link>
          <Link className="cs-btn cs-btn-primary" href={h("/leaderboard")}>
            Leaderboard
          </Link>
        </div>
      </div>
    </section>
  );
}
