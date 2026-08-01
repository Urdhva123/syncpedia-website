"use client";

import { useEffect, useRef, type CSSProperties } from "react";

const VALUES = [
  {
    title: "Honesty and Integrity",
    body: "We uphold honesty, transparency, and ethical practices in everything we do, building trust with learners consistently.",
    className: "accent-orange",
    icon: "✦",
    iconClass: "orange-icon",
  },
  {
    title: "Commitment to Excellence",
    body: "We strive for the highest quality in our courses, mentorship, and services, ensuring meaningful results for everyone.",
    className: "filled green accent-white",
    icon: "★",
    iconClass: "",
  },
  {
    title: "Creative Learning Innovation",
    body: "We continuously explore new ideas, technologies, and strategies to enhance learning experiences and drive impactful growth.",
    className: "accent-green",
    icon: "✦ ✦",
    iconClass: "yellow-stars",
  },
] as const;

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

export function AboutValues() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const stickyRef = useRef<HTMLDivElement | null>(null);
  const stackRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const section = sectionRef.current;
    const sticky = stickyRef.current;
    const stack = stackRef.current;
    if (!section || !sticky || !stack) return;

    const cards = [...stack.querySelectorAll<HTMLElement>(".value-card")];
    if (cards.length < 2) return;

    const reduceMq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const mobileMq = window.matchMedia("(max-width: 760px)");

    let current = 0;
    let startStep = 300;
    let endStep = 56;
    let raf = 0;
    let running = true;

    const measure = () => {
      if (mobileMq.matches) {
        stack.style.removeProperty("height");
        section.style.removeProperty("height");
        cards.forEach((card) => {
          card.style.setProperty("--value-y", "0px");
        });
        return;
      }

      const cardH = cards[0]?.offsetHeight || 232;
      // Start: cards sit fully below each other (enter from bottom).
      startStep = cardH + 28;
      // End: tight stack so only a notch of lower cards peeks out.
      endStep = 54;

      // Keep stack at the FINAL stacked height so there is no empty cream
      // under the last card after the animation settles.
      stack.style.height = `${cardH + endStep * (cards.length - 1) + 12}px`;

      // Compact scroll: finish stacking, then hand off to the next section.
      const perCard = Math.round(window.innerHeight * 0.48);
      const hold = 32;
      section.style.height = `${sticky.offsetHeight + perCard * (cards.length - 1) + hold}px`;

      // Initial pose: stacked far apart downward (overflows visually while scrolling).
      cards.forEach((card, index) => {
        card.style.setProperty("--value-y", `${(startStep * index).toFixed(1)}px`);
      });
    };

    const readTarget = () => {
      if (mobileMq.matches) return 1;
      const rect = section.getBoundingClientRect();
      const total = Math.max(section.offsetHeight - sticky.offsetHeight, 1);
      return clamp(-rect.top / total, 0, 1);
    };

    const paint = (progress: number) => {
      const moves = Math.max(cards.length - 1, 1);
      // Use nearly all scroll progress so the last card settles as the section ends.
      const usable = 0.96;
      const slice = usable / moves;

      cards.forEach((card, index) => {
        if (mobileMq.matches) {
          card.style.setProperty("--value-y", "0px");
          return;
        }
        if (index === 0) {
          card.style.setProperty("--value-y", "0px");
          return;
        }

        // Sum gaps above this card: settled cards use endStep,
        // the active moving card interpolates, cards below stay at startStep.
        let y = 0;
        for (let i = 1; i <= index; i += 1) {
          const iStart = (i - 1) * slice;
          const iLocal = clamp((progress - iStart) / slice, 0, 1);
          const iEased = iLocal * iLocal * (3 - 2 * iLocal);
          y += startStep + (endStep - startStep) * iEased;
        }
        card.style.setProperty("--value-y", `${y.toFixed(1)}px`);
      });
    };

    const tick = () => {
      if (!running) return;
      const target = readTarget();
      current += (target - current) * (reduceMq.matches ? 1 : 0.08);
      if (Math.abs(target - current) < 0.0004) current = target;
      paint(current);
      raf = requestAnimationFrame(tick);
    };

    const onResize = () => {
      measure();
      current = readTarget();
      paint(current);
    };

    measure();
    raf = requestAnimationFrame(tick);
    window.addEventListener("resize", onResize, { passive: true });
    mobileMq.addEventListener("change", onResize);
    reduceMq.addEventListener("change", onResize);

    return () => {
      running = false;
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
      mobileMq.removeEventListener("change", onResize);
      reduceMq.removeEventListener("change", onResize);
    };
  }, []);

  return (
    <section className="section about-values cream-section" id="values" ref={sectionRef}>
      <div className="values-sticky" ref={stickyRef}>
        <div className="values-layout">
          <div className="values-copy reveal visible">
            <p className="script-label">Core Values</p>
            <h2>The principles that truly guide us forward</h2>
            <p>Every lesson is hands-on, screen-shared, and built for real operators.</p>
          </div>
          <div className="values-cards" ref={stackRef}>
            {VALUES.map((v, i) => (
              <article
                key={v.title}
                className={`value-card ${v.className}`}
                style={{ ["--value-index" as string]: i } as CSSProperties}
              >
                <div className={`value-icon ${v.iconClass}`.trim()} aria-hidden="true">
                  {v.icon}
                </div>
                <h3>{v.title}</h3>
                <p>{v.body}</p>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
