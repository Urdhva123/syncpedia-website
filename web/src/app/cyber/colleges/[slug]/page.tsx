"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { csFetch, useCyberBase } from "@/lib/cybersync/client";
import { cyberHref } from "@/lib/cybersync/paths";

export default function CollegeProfilePage() {
  const { slug } = useParams<{ slug: string }>();
  const base = useCyberBase();
  const h = (p: string) => cyberHref(p, base);
  const [data, setData] = useState<any>(null);
  const [err, setErr] = useState("");

  useEffect(() => {
    if (!slug) return;
    void csFetch(`/api/cybersync/colleges/${encodeURIComponent(slug)}`)
      .then(setData)
      .catch((e) => setErr(e instanceof Error ? e.message : "Not found"));
  }, [slug]);

  if (err) {
    return (
      <section className="cs-section">
        <div className="cs-shell cs-empty">
          <strong>{err}</strong>
          <Link href={h("/colleges")}>Back to colleges</Link>
        </div>
      </section>
    );
  }
  if (!data) {
    return (
      <section className="cs-section">
        <div className="cs-shell">Loading…</div>
      </section>
    );
  }

  const c = data.college;
  const r = data.ranking;

  return (
    <section className="cs-section">
      <div className="cs-shell">
        <p className="cs-kicker">
          {c.city}, {c.state}
        </p>
        <h2>{c.name}</h2>
        <p className="cs-sub">{c.university || "CyberSync college profile"}</p>
        <div className="cs-grid-3">
          <article className="cs-card">
            <h3>College rank</h3>
            <p>
              <strong style={{ fontSize: "1.8rem", color: "var(--cs-ink)" }}>
                {r ? `#${String(r.rank).padStart(2, "0")}` : "—"}
              </strong>
            </p>
          </article>
          <article className="cs-card">
            <h3>Participants</h3>
            <p>
              <strong style={{ fontSize: "1.8rem", color: "var(--cs-ink)" }}>{r?.participants ?? 0}</strong>
            </p>
          </article>
          <article className="cs-card">
            <h3>Scholarships</h3>
            <p>
              <strong style={{ fontSize: "1.8rem", color: "var(--cs-ink)" }}>{r?.scholarshipWinners ?? 0}</strong>
            </p>
          </article>
        </div>
        <div className="cs-grid-3" style={{ marginTop: 12 }}>
          <article className="cs-card">
            <h3>Top score</h3>
            <p>{r?.topScore ?? "—"}</p>
          </article>
          <article className="cs-card">
            <h3>Average</h3>
            <p>{r?.averageScore ?? "—"}</p>
          </article>
          <article className="cs-card">
            <h3>In top 50</h3>
            <p>{r?.top50 ?? 0}</p>
          </article>
        </div>

        <h3 style={{ marginTop: 28 }}>Student ranking</h3>
        <div className="cs-table-wrap" style={{ marginTop: 12 }}>
          <table className="cs-table">
            <thead>
              <tr>
                <th>Rank</th>
                <th>Student</th>
                <th>Score</th>
                <th>Percentile</th>
                <th>Scholarship</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {(data.students || []).map((s: any) => (
                <tr key={s.rank + s.displayName}>
                  <td>#{String(s.rank).padStart(2, "0")}</td>
                  <td>{s.displayName}</td>
                  <td>{s.score}</td>
                  <td>{s.percentile}</td>
                  <td>{s.scholarship || "—"}</td>
                  <td>{s.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!data.students?.length ? (
          <div className="cs-empty" style={{ marginTop: 12 }}>
            <strong>No published student ranks yet</strong>
          </div>
        ) : null}
        <p className="cs-sub" style={{ marginTop: 16 }}>
          {data.methodology?.summary}
        </p>
        <Link className="cs-btn cs-btn-ghost" href={h("/leaderboard")}>
          Full leaderboard
        </Link>
      </div>
    </section>
  );
}
