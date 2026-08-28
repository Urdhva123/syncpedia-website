"use client";

import { useCallback, useState, type KeyboardEvent } from "react";
import { ScholStepAnim, type ScholAnimKind } from "@/components/cybersync/ScholStepAnim";

type Stage = {
  id: string;
  kind: ScholAnimKind;
  animLabel: string;
  index: string;
  title: string;
  desc: string;
  result?: boolean;
};

const STAGES: Stage[] = [
  {
    id: "p2-exam",
    kind: "exam",
    animLabel: "Laptop typing and pen writing the same exam",
    index: "01",
    title: "Write the same monthly exam",
    desc: "One attempt in the open exam window — same board as everyone.",
  },
  {
    id: "p2-ranks",
    kind: "ranks-456",
    animLabel: "Ranks 4 to 6 with live fill motion",
    index: "02",
    title: "Aim for ranks 4, 5 or 6",
    desc: "Different from Top 3 — this band wins half scholarship.",
  },
  {
    id: "p2-lock",
    kind: "locked-456",
    animLabel: "Ranks 4 to 6 podium with lock pulse",
    index: "03",
    title: "Month ends — #4 #5 #6 locked",
    desc: "If you finish at 4th, 5th or 6th place, you are selected for half seat.",
  },
  {
    id: "p2-result",
    kind: "result-50",
    animLabel: "50 percent scholarship badge with spark motion",
    index: "04",
    title: "Those 3 get 50% scholarship",
    desc: "Half CyberSync seat fee — you pay only 50%.",
    result: true,
  },
];

const BARS = [
  { rank: 1, h: 88, band: "p1" },
  { rank: 2, h: 72, band: "p1" },
  { rank: 3, h: 58, band: "p1" },
  { rank: 4, h: 80, band: "p2" },
  { rank: 5, h: 64, band: "p2" },
  { rank: 6, h: 48, band: "p2" },
] as const;

function IconExam() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M8 4.5h8.5A1.5 1.5 0 0 1 18 6v13.5H8.5A1.5 1.5 0 0 1 7 18V6a1.5 1.5 0 0 1 1.5-1.5H8z" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <path d="M7 6.5H6A1.5 1.5 0 0 0 4.5 8v11A1.5 1.5 0 0 0 6 20.5h11" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <path d="M10 9h5M10 12.5h5M10 16h3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

function IconRanks() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M6 17V11M12 17V7M18 17v-4" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  );
}

function IconLock() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <rect x="6" y="11" width="12" height="9" rx="2" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <path d="M8.5 11V8.5a3.5 3.5 0 0 1 7 0V11" fill="none" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}

function IconHalf() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="7.5" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <path d="M12 4.5v15" stroke="currentColor" strokeWidth="1.6" />
      <path d="M12 4.5a7.5 7.5 0 0 1 0 15Z" fill="currentColor" opacity="0.4" />
    </svg>
  );
}

const RAIL_ICONS = [IconExam, IconRanks, IconLock, IconHalf];

function Gauge50() {
  const r = 54;
  const c = 2 * Math.PI * r;
  const track = c * 0.75;
  const fill = track * 0.5;
  const ticks = Array.from({ length: 24 }, (_, i) => i);

  return (
    <svg className="cs-p2-dial-svg" viewBox="0 0 140 140" aria-hidden="true">
      <defs>
        <filter id="cs-p2-glow" x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur stdDeviation="2.4" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      <circle cx="70" cy="70" r="64" fill="none" stroke="rgba(197,160,89,0.14)" strokeWidth="1" />
      {ticks.map((i) => {
        const a = ((i / 24) * 270 - 135) * (Math.PI / 180);
        const inner = i % 3 === 0 ? 58 : 60;
        return (
          <line
            key={i}
            x1={70 + Math.cos(a) * inner}
            y1={70 + Math.sin(a) * inner}
            x2={70 + Math.cos(a) * 63}
            y2={70 + Math.sin(a) * 63}
            stroke="rgba(197,160,89,0.35)"
            strokeWidth={i % 3 === 0 ? 1.4 : 0.7}
          />
        );
      })}
      <circle
        cx="70"
        cy="70"
        r={r}
        fill="none"
        stroke="rgba(255,255,255,0.07)"
        strokeWidth="8"
        strokeDasharray={`${track} ${c}`}
        strokeLinecap="round"
        transform="rotate(135 70 70)"
      />
      <circle
        cx="70"
        cy="70"
        r={r}
        fill="none"
        stroke="#c5a059"
        strokeWidth="8"
        strokeDasharray={`${fill} ${c}`}
        strokeLinecap="round"
        transform="rotate(135 70 70)"
        filter="url(#cs-p2-glow)"
      />
    </svg>
  );
}

export function Path2GoldDash() {
  const [active, setActive] = useState(1);
  const stage = STAGES[active]!;

  const move = useCallback((dir: number) => {
    setActive((i) => (i + dir + STAGES.length) % STAGES.length);
  }, []);

  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowDown" || e.key === "ArrowRight") {
      e.preventDefault();
      move(1);
    } else if (e.key === "ArrowUp" || e.key === "ArrowLeft") {
      e.preventDefault();
      move(-1);
    }
  };

  return (
    <div
      className="cs-p2-dash"
      tabIndex={0}
      onKeyDown={onKey}
      aria-label="Ranks 4 to 6 scholarship process"
    >
      <nav className="cs-p2-rail" aria-label="Path 2 stages">
        {STAGES.map((item, i) => {
          const Icon = RAIL_ICONS[i]!;
          return (
            <button
              key={item.id}
              type="button"
              className={i === active ? "is-on" : ""}
              aria-pressed={i === active}
              aria-label={`${item.index}: ${item.title}`}
              onClick={() => setActive(i)}
            >
              <Icon />
            </button>
          );
        })}
        <span className="cs-p2-rail-wave" aria-hidden="true" />
      </nav>

      <header className="cs-p2-head">
        <span className="cs-p2-kicker">Path 2</span>
        <h3>Ranks 4–6 → 50% scholarship</h3>
        <span className="cs-p2-live">Every month</span>
      </header>

      <section className="cs-p2-card cs-p2-gauge">
        <div className="cs-p2-dial">
          <Gauge50 />
          <div className="cs-p2-dial-read">
            <strong>50%</strong>
            <em>scholarship</em>
          </div>
        </div>
        <p>Half seat · you pay only 50%</p>
      </section>

      <section className="cs-p2-card cs-p2-ranks">
        <p className="cs-p2-label">Rank band</p>
        <div className="cs-p2-rank-pills">
          <span>#4</span>
          <span>#5</span>
          <span>#6</span>
        </div>
        <div className="cs-p2-bars" aria-hidden="true">
          {BARS.map((bar) => (
            <i key={bar.rank} className={bar.band === "p2" ? "is-on" : ""} style={{ height: `${bar.h}%` }}>
              <b>{bar.rank}</b>
            </i>
          ))}
        </div>
        <small>Path 1 takes 1–3 · Path 2 takes 4–6</small>
      </section>

      <section className="cs-p2-card cs-p2-rule">
        <p className="cs-p2-label">Half seat</p>
        <h4>50% scholarship</h4>
        <p>
          Same exam as Path 1. Finish the month in <b>#4, #5 or #6</b> → you pay only half.
        </p>
      </section>

      <section className="cs-p2-card cs-p2-stage">
        <div className="cs-p2-stage-art">
          <ScholStepAnim kind={stage.kind} label={stage.animLabel} />
        </div>
        <div className="cs-p2-stage-copy">
          <span>{stage.index}</span>
          <h4>{stage.title}</h4>
          <p>{stage.desc}</p>
        </div>
      </section>

      <ol className="cs-p2-card cs-p2-list">
        {STAGES.map((item, i) => (
          <li key={item.id}>
            <button type="button" className={i === active ? "is-on" : ""} onClick={() => setActive(i)}>
              <em>{item.index}</em>
              <strong>{item.title}</strong>
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}
