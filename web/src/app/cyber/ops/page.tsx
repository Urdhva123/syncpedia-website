"use client";

import { useEffect, useState } from "react";
import { appsApiBase } from "@/lib/api";
import { readAdminSession } from "@/lib/session";
import { csFetch } from "@/lib/cybersync/client";

export default function CyberOpsPage() {
  const [stats, setStats] = useState<any>(null);
  const [msg, setMsg] = useState("");
  const [statusOverride, setStatusOverride] = useState("EXAM_LIVE");

  async function adminFetch(path: string, body?: Record<string, unknown>) {
    const s = readAdminSession();
    if (!s?.token) throw new Error("Sign in at admin.syncpedia.in first.");
    const res = await fetch(`${appsApiBase()}${path}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${s.token}`,
      },
      body: JSON.stringify(body || {}),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || "Admin request failed");
    return data;
  }

  async function refresh() {
    try {
      const s = readAdminSession();
      if (!s?.token) {
        setMsg("Open admin.syncpedia.in, sign in, then return here.");
        const pub = await csFetch<{ cycle: unknown }>("/api/cybersync/cycle");
        setStats({ cycle: pub.cycle });
        return;
      }
      const res = await fetch(`${appsApiBase()}/api/admin/cybersync/stats`, {
        headers: { Authorization: `Bearer ${s.token}` },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Unauthorized");
      setStats(data);
      setMsg("");
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Failed");
    }
  }

  useEffect(() => {
    void refresh();
  }, []);

  return (
    <section className="cs-section">
      <div className="cs-shell">
        <p className="cs-kicker">Ops</p>
        <h2>CyberSync monthly cycle controls</h2>
        <p className="cs-sub">Uses Syncpedia admin session. Never invents leaderboard rows — publish from real results.</p>
        {msg ? <p>{msg}</p> : null}
        {stats ? (
          <div className="cs-grid-3">
            <article className="cs-card">
              <h3>Cycle</h3>
              <p>
                {stats.cycle?.label} · {String(stats.cycle?.status || "").replace(/_/g, " ")}
              </p>
            </article>
            <article className="cs-card">
              <h3>Students / colleges</h3>
              <p>
                {stats.students ?? "—"} / {stats.colleges ?? "—"}
              </p>
            </article>
            <article className="cs-card">
              <h3>Questions / results</h3>
              <p>
                {stats.questions ?? "—"} / {stats.results ?? "—"}
              </p>
            </article>
          </div>
        ) : null}
        <div className="cs-hero-ctas" style={{ marginTop: 16 }}>
          <label>
            Status override{" "}
            <select value={statusOverride} onChange={(e) => setStatusOverride(e.target.value)}>
              {[
                "REGISTRATION_OPEN",
                "EXAM_LIVE",
                "EXAM_CLOSED",
                "RESULTS_LIVE",
                "COHORT_APPLICATIONS_OPEN",
                "COHORT_IN_PROGRESS",
                "CAPSTONE_WEEK",
                "INTERNSHIP_SELECTION",
              ].map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            className="cs-btn cs-btn-primary"
            onClick={() =>
              void adminFetch("/api/admin/cybersync/cycles", { statusOverride })
                .then(() => refresh())
                .catch((e) => setMsg(e.message))
            }
          >
            Update cycle status
          </button>
          <button
            type="button"
            className="cs-btn cs-btn-lime"
            onClick={() =>
              void adminFetch("/api/admin/cybersync/leaderboards/publish", {})
                .then(() => {
                  setMsg("Leaderboard snapshot published.");
                  return refresh();
                })
                .catch((e) => setMsg(e.message))
            }
          >
            Publish leaderboard snapshot
          </button>
          <button type="button" className="cs-btn cs-btn-ghost" onClick={() => void refresh()}>
            Refresh
          </button>
        </div>
      </div>
    </section>
  );
}
