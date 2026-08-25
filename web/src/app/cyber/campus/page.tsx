"use client";

import { useEffect, useState } from "react";
import { csFetch } from "@/lib/cybersync/client";

export default function CampusModePage() {
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    void csFetch("/api/cybersync/campus").then(setData).catch(() => setData(null));
  }, []);

  const cycle = data?.cycle;

  return (
    <section className="cs-section" style={{ paddingTop: 28 }}>
      <div className="cs-shell" style={{ maxWidth: 980 }}>
        <p className="cs-kicker" style={{ fontSize: 14 }}>
          Campus presentation · Telangana + Andhra Pradesh
        </p>
        <h1 style={{ fontSize: "clamp(2.8rem, 7vw, 5rem)", letterSpacing: "-0.05em", margin: "8px 0 12px" }}>
          CyberSync
        </h1>
        <p style={{ fontSize: "1.25rem", color: "var(--cs-muted)", marginBottom: 28 }}>
          {cycle?.label || "Current month"} · {String(cycle?.status || "").replace(/_/g, " ")}
        </p>
        <div className="cs-grid-3">
          <article className="cs-card">
            <h3>Students</h3>
            <p style={{ fontSize: "2.4rem", fontWeight: 800, color: "var(--cs-ink)" }}>
              {data?.studentsParticipating ?? 0}
            </p>
          </article>
          <article className="cs-card">
            <h3>Colleges</h3>
            <p style={{ fontSize: "2.4rem", fontWeight: 800, color: "var(--cs-ink)" }}>
              {data?.collegesParticipating ?? 0}
            </p>
          </article>
          <article className="cs-card">
            <h3>Scholarships</h3>
            <p style={{ fontSize: "1.2rem", fontWeight: 800, color: "var(--cs-ink)" }}>
              Top 3 · 100%
              <br />
              Rank 4–6 · 50%
            </p>
          </article>
        </div>
        <div className="cs-grid-2" style={{ marginTop: 18 }}>
          <article className="cs-card">
            <h3>Top colleges</h3>
            <ul style={{ margin: "10px 0 0", paddingLeft: 18 }}>
              {(data?.topColleges || []).map((c: any) => (
                <li key={c.slug}>
                  #{c.rank} {c.name} · {c.participants} students
                </li>
              ))}
              {!data?.topColleges?.length ? <li>Published after results</li> : null}
            </ul>
          </article>
          <article className="cs-card">
            <h3>Top students</h3>
            <ul style={{ margin: "10px 0 0", paddingLeft: 18 }}>
              {(data?.topStudents || []).map((s: any) => (
                <li key={s.rank}>
                  #{s.rank} {s.displayName} · {s.score}
                </li>
              ))}
              {!data?.topStudents?.length ? <li>Published after results</li> : null}
            </ul>
          </article>
        </div>
        <p style={{ marginTop: 28, fontSize: "1.4rem", fontWeight: 800 }}>
          Next: 14-week cohort · 3-person teams · Top 2 teams internship opportunity
        </p>
      </div>
    </section>
  );
}
