"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { csFetch, useCyberBase } from "@/lib/cybersync/client";
import { cyberHref } from "@/lib/cybersync/paths";

type CollegeRow = {
  slug: string;
  name: string;
  city: string;
  state: string;
  collegeRank: number | null;
  studentsRanked: number;
  participants: number;
  top10: number;
  top50: number;
  scholarshipWinners: number;
  topScore: number | null;
};

type Board = {
  cycle: { slug: string; label: string };
  total: number;
  telangana: number;
  andhra: number;
  colleges: CollegeRow[];
};

export default function CollegesPage() {
  const base = useCyberBase();
  const h = (p: string) => cyberHref(p, base);
  const [q, setQ] = useState("");
  const [state, setState] = useState("");
  const [board, setBoard] = useState<Board | null>(null);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const [copy, setCopy] = useState({
    collegesKicker: "Telangana + Andhra Pradesh · ranked campuses",
    collegesTitle: "College ranks",
    collegesIntro: "",
  });
  const dragRef = useRef({
    active: false,
    moved: false,
    startX: 0,
    scrollLeft: 0,
  });

  useEffect(() => {
    void csFetch<{
      content: { collegesKicker?: string; collegesTitle?: string; collegesIntro?: string };
    }>("/api/cybersync/content")
      .then((r) => {
        const c = r.content || {};
        setCopy({
          collegesKicker: c.collegesKicker || "Telangana + Andhra Pradesh · ranked campuses",
          collegesTitle: c.collegesTitle || "College ranks",
          collegesIntro: c.collegesIntro || "",
        });
      })
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    const t = window.setTimeout(() => {
      const qs = new URLSearchParams({ board: "1", limit: "50" });
      if (q) qs.set("q", q);
      if (state) qs.set("state", state);
      void csFetch<Board>(`/api/cybersync/colleges?${qs}`)
        .then(setBoard)
        .catch(() => setBoard(null));
    }, 150);
    return () => window.clearTimeout(t);
  }, [q, state]);

  // Horizontal drag only when the table overflows sideways — never intercept vertical page scroll
  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;
    const drag = dragRef.current;

    const onDown = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || e.button !== 0) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest("a, button, input, select, label")) return;
      if (el.scrollWidth <= el.clientWidth + 1) return;
      drag.active = true;
      drag.moved = false;
      drag.startX = e.clientX;
      drag.scrollLeft = el.scrollLeft;
      el.classList.add("is-dragging");
      try {
        el.setPointerCapture(e.pointerId);
      } catch {
        /* ignore */
      }
    };

    const onMove = (e: PointerEvent) => {
      if (!drag.active) return;
      const dx = e.clientX - drag.startX;
      if (Math.abs(dx) > 3) drag.moved = true;
      el.scrollLeft = drag.scrollLeft - dx;
      e.preventDefault();
    };

    const onUp = (e: PointerEvent) => {
      if (!drag.active) return;
      drag.active = false;
      el.classList.remove("is-dragging");
      try {
        el.releasePointerCapture(e.pointerId);
      } catch {
        /* ignore */
      }
    };

    const onClickCapture = (e: MouseEvent) => {
      if (!drag.moved) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest("a")) {
        e.preventDefault();
        e.stopPropagation();
      }
      drag.moved = false;
    };

    el.addEventListener("pointerdown", onDown);
    el.addEventListener("pointermove", onMove, { passive: false });
    el.addEventListener("pointerup", onUp);
    el.addEventListener("pointercancel", onUp);
    el.addEventListener("click", onClickCapture, true);
    return () => {
      el.removeEventListener("pointerdown", onDown);
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerup", onUp);
      el.removeEventListener("pointercancel", onUp);
      el.removeEventListener("click", onClickCapture, true);
    };
  }, []);

  const rows = useMemo(() => {
    return [...(board?.colleges || [])].sort((a, b) => (a.collegeRank || 9999) - (b.collegeRank || 9999));
  }, [board?.colleges]);

  return (
    <section className="cs-section">
      <div className="cs-shell">
        <p className="cs-kicker">{copy.collegesKicker}</p>
        <h2>{copy.collegesTitle}</h2>
        <p className="cs-sub">
          {copy.collegesIntro
            ? copy.collegesIntro
            : board
              ? `Top ${rows.length} ranked colleges · ${board.telangana} Telangana · ${board.andhra} Andhra Pradesh · ${board.cycle.label}`
              : "Loading top ranked colleges…"}
        </p>
        <div className="cs-filters">
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search college…" />
          <select value={state} onChange={(e) => setState(e.target.value)}>
            <option value="">All states</option>
            <option value="Telangana">Telangana</option>
            <option value="Andhra Pradesh">Andhra Pradesh</option>
          </select>
          <Link className="cs-btn cs-btn-ghost" href={h("/leaderboard")}>
            Student leaderboard
          </Link>
        </div>

        <div ref={scrollerRef} className="cs-table-wrap cs-drag-scroll cs-colleges-scroll" style={{ marginTop: 16 }}>
          <table className="cs-table cs-colleges-table">
            <thead>
              <tr>
                <th>College rank</th>
                <th>College</th>
                <th>State</th>
                <th>Students ranked</th>
                <th>In top 10</th>
                <th>In top 50</th>
                <th>Scholarships</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((c) => (
                <tr key={c.slug}>
                  <td>{c.collegeRank != null ? `#${String(c.collegeRank).padStart(2, "0")}` : "—"}</td>
                  <td>
                    <Link href={h(`/colleges/${c.slug}`)}>{c.name}</Link>
                    <div className="cs-sub" style={{ margin: 0, fontSize: "0.78rem" }}>
                      {c.city}
                    </div>
                  </td>
                  <td>{c.state === "Telangana" ? "TG" : "AP"}</td>
                  <td>{c.studentsRanked}</td>
                  <td>{c.top10}</td>
                  <td>{c.top50}</td>
                  <td>{c.scholarshipWinners}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {!rows.length ? (
          <div className="cs-empty" style={{ marginTop: 16 }}>
            <strong>No ranked colleges matched</strong>
            Try another search or state filter.
          </div>
        ) : null}
      </div>
    </section>
  );
}
