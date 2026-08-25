"use client";

import { useEffect, useRef, useState } from "react";

const STEPS = [
  {
    title: "Campus visit",
    action: "We visit your college and brief leadership & students on the full partnership.",
  },
  {
    title: "Selection exam",
    action: "Merit exam: ranks 1–3 get fully funded seats; ranks 4–6 get 50% scholarship.",
  },
  {
    title: "Teams of 3",
    action: "Selected students form squads of three for labs, peer review, and research.",
  },
  {
    title: "3.5-month training",
    action: "LLM + cybersecurity with real-time scenarios, ethical hacking, and mentors.",
  },
  {
    title: "Final exam",
    action: "Completion assessment evaluates applied skills and research readiness.",
  },
  {
    title: "Top 6 placement",
    action: "Outstanding performers receive priority consideration at Syncpedia Technologies.",
  },
];

const BETWEEN = [
  "Present goals, scholarships & outcomes",
  "Award seats by exam rank",
  "Lock squads & start cohort",
  "Hands-on labs every week",
  "Rank top performers",
];

export function PartnerRoadmap() {
  const ref = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [unlocked, setUnlocked] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const onScroll = () => {
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      // Unlock steps as the road moves through the viewport
      const start = vh * 0.75;
      const traveled = start - rect.top;
      const total = rect.height * 0.85;
      const progress = Math.min(1, Math.max(0, traveled / Math.max(total, 1)));
      const step = Math.min(STEPS.length - 1, Math.floor(progress * STEPS.length));
      setUnlocked(step);
      setActive(step);
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  return (
    <div className="p-highway is-on" ref={ref}>
      <ol className="p-highway-list">
        {STEPS.map((step, i) => {
          const shown = i <= unlocked;
          return (
            <li
              key={step.title}
              className={`p-highway-block ${shown ? "is-shown" : "is-pending"}`}
              style={{ ["--i" as string]: String(i) }}
            >
              <div
                className={`p-checkpoint ${i === active ? "is-active" : ""} ${i < active ? "is-done" : ""}`}
              >
                <button
                  type="button"
                  className="p-checkpoint-pin"
                  aria-label={`Step ${i + 1}: ${step.title}`}
                  aria-current={i === active ? "step" : undefined}
                  onClick={() => {
                    setActive(i);
                    setUnlocked((u) => Math.max(u, i));
                  }}
                >
                  <span className="p-checkpoint-num">{String(i + 1).padStart(2, "0")}</span>
                </button>
                <button
                  type="button"
                  className="p-checkpoint-card"
                  onClick={() => {
                    setActive(i);
                    setUnlocked((u) => Math.max(u, i));
                  }}
                >
                  <h3 className="p-checkpoint-title">{step.title}</h3>
                  <p className="p-checkpoint-body">{step.action}</p>
                </button>
              </div>

              {i < BETWEEN.length && (
                <div
                  className={`p-road-seg ${i < unlocked ? "is-passed" : ""} ${i === unlocked ? "is-current" : ""} ${i < unlocked ? "is-shown" : "is-pending"}`}
                  aria-hidden="true"
                >
                  <div className="p-road-dots" />
                  <div className="p-road-sign">
                    <span>{BETWEEN[i]}</span>
                  </div>
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
