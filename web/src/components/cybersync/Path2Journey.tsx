"use client";

import { useEffect, useState } from "react";

const MOMENTS = [
  {
    id: "exam",
    step: "01",
    kicker: "Exam",
    title: "Write the same monthly exam",
    line: "One attempt. Same board as Path 1.",
    src: "/assets/cybersync/path2/exam.jpg",
    alt: "SAT-style exam answer sheet and pencil, Unsplash photograph",
    frame: "rect",
    tone: "bw",
  },
  {
    id: "ranks",
    step: "02",
    kicker: "Ranks",
    title: "Aim for #4, #5 or #6",
    line: "This band wins half scholarship.",
    src: "/assets/cybersync/path2/ranks.jpg",
    alt: "Students gathered around a laptop in a library, Unsplash photograph",
    frame: "cut",
    tone: "color",
    bubble: "#4  #5  #6",
  },
  {
    id: "lock",
    step: "03",
    kicker: "Lock",
    title: "Month ends — band locked",
    line: "Finish 4th, 5th or 6th to be selected.",
    src: "/assets/cybersync/path2/lock.jpg",
    alt: "Wireframe figure pointing at a digital padlock as the rank band locks",
    frame: "arch",
    tone: "color",
  },
  {
    id: "result",
    step: "★",
    kicker: "Result",
    title: "Those 3 get 50%",
    line: "Half seat fee — you pay only 50%.",
    src: "/assets/cybersync/path2/result.jpg",
    alt: "Graduates throwing caps, Pexels photograph",
    frame: "round",
    tone: "color",
    bubble: "50% SEAT",
    result: true,
  },
];

const TICK_MS = 3600;

/** Original line-art campus — CSS/SVG, not a generated photo. */
function BuildingSketch() {
  return (
    <svg className="cs-p2-story-build" viewBox="0 0 280 160" aria-hidden="true">
      <g fill="none" stroke="currentColor" strokeWidth="1.2">
        <path d="M40 148 H240" />
        <path d="M70 148 V72 H210 V148" />
        <path d="M70 72 L140 28 L210 72" />
        <rect x="118" y="108" width="44" height="40" />
        <path d="M92 92 h18 v22 H92z M170 92 h18 v22 h-18z M92 122 h18 v18 H92z M170 122 h18 v18 h-18z" />
        <circle cx="140" cy="54" r="7" />
      </g>
    </svg>
  );
}

/** Original wooden desk mark, ACE-style object. */
function DeskMark() {
  return (
    <svg className="cs-p2-story-desk" viewBox="0 0 120 88" aria-hidden="true">
      <rect x="8" y="28" width="104" height="10" rx="2" fill="#c47a32" />
      <rect x="12" y="22" width="96" height="8" rx="1.5" fill="#e8a04a" />
      <rect x="18" y="38" width="8" height="42" fill="#8a5520" />
      <rect x="94" y="38" width="8" height="42" fill="#8a5520" />
      <rect x="28" y="38" width="64" height="6" fill="#d4893a" />
    </svg>
  );
}

function PeopleMarks() {
  return (
    <svg className="cs-p2-story-people" viewBox="0 0 160 36" aria-hidden="true">
      {[12, 36, 60, 84, 108, 132].map((x) => (
        <g key={x} fill="currentColor">
          <circle cx={x} cy="8" r="6" />
          <path d={`M${x - 10} 34c0-10 4.5-16 10-16s10 6 10 16`} />
        </g>
      ))}
    </svg>
  );
}

/** Path 2 — collage timeline. Auto-plays; your pointer also selects a step. */
export function Path2Journey() {
  const [active, setActive] = useState(0);
  const [held, setHeld] = useState(false);
  const current = MOMENTS[active] ?? MOMENTS[0];

  useEffect(() => {
    if (held) return;
    const id = window.setTimeout(() => {
      setActive((i) => (i + 1) % MOMENTS.length);
    }, TICK_MS);
    return () => window.clearTimeout(id);
  }, [active, held]);

  return (
    <div className="cs-p2-story" data-step={String(active)}>
      <header className="cs-p2-story-head">
        <p>How Path 2 works</p>
        <h3>
          <span>PATH 2</span>
          RANKS 4–6
        </h3>
      </header>

      <div
        className="cs-p2-story-collage"
        onPointerLeave={() => setHeld(false)}
      >
        <BuildingSketch />
        <DeskMark />

        <figure className="cs-p2-story-extra is-lecture" aria-hidden="true">
          <picture>
            <source srcSet="/assets/cybersync/path2/lecture.webp?v=5" type="image/webp" />
            <img src="/assets/cybersync/path2/lecture.jpg?v=5" alt="" />
          </picture>
        </figure>
        <figure className="cs-p2-story-extra is-student" aria-hidden="true">
          <picture>
            <source srcSet="/assets/cybersync/path2/student.webp?v=5" type="image/webp" />
            <img src="/assets/cybersync/path2/student.jpg?v=5" alt="" />
          </picture>
        </figure>
        <figure className="cs-p2-story-extra is-team" aria-hidden="true">
          <picture>
            <source srcSet="/assets/cybersync/path2/team.webp?v=5" type="image/webp" />
            <img src="/assets/cybersync/path2/team.jpg?v=5" alt="" />
          </picture>
        </figure>

        <div className="cs-p2-story-sun" aria-hidden="true">
          <strong>50%</strong>
          <span>half seat</span>
        </div>

        <div className="cs-p2-story-axis" aria-hidden="true">
          <i style={{ width: `${((active + 1) / MOMENTS.length) * 100}%` }} />
        </div>

        <ol className="cs-p2-story-row">
          {MOMENTS.map((m, index) => (
            <li
              key={m.id}
              className={`${m.tone} is-${m.frame}${index === active ? " is-on" : ""}${m.result ? " is-win" : ""}`}
              tabIndex={0}
              onPointerEnter={() => {
                setHeld(true);
                setActive(index);
              }}
              onFocus={() => {
                setHeld(true);
                setActive(index);
              }}
            >
              <em>{m.step}</em>
              <figure>
                <picture>
                  <source srcSet={`${m.src.replace(".jpg", ".webp")}?v=6`} type="image/webp" />
                  <img
                    src={`${m.src}?v=6`}
                    alt={m.alt}
                    width={2000}
                    height={1333}
                    sizes="(max-width: 820px) 48vw, 22vw"
                    decoding={index === 0 ? "sync" : "async"}
                  />
                </picture>
                {m.bubble ? <b>{m.bubble}</b> : null}
              </figure>
              <strong>{m.kicker}</strong>
              <h4>{m.title}</h4>
              <p>{m.line}</p>
            </li>
          ))}
        </ol>
      </div>

      <div className="cs-p2-story-foot">
        <p className="cs-p2-story-now" aria-live="polite">
          <span>{current.kicker}</span>
          {current.title}
        </p>
        <PeopleMarks />
        <ul>
          <li>
            <em>#1–3</em>
            <span>Path 1</span>
            <b>100%</b>
          </li>
          <li className="is-win">
            <em>#4–6</em>
            <span>Path 2</span>
            <b>50%</b>
          </li>
          <li>
            <em>#7+</em>
            <span>None</span>
            <b>—</b>
          </li>
        </ul>
      </div>
    </div>
  );
}
