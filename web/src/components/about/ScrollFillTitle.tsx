"use client";

import { useEffect, useRef } from "react";

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

/** Words start grey and turn black left→right as you scroll. */
export function ScrollFillTitle({
  words,
  className = "",
  as: Tag = "h1",
  "aria-label": ariaLabel,
}: {
  words: readonly string[];
  className?: string;
  as?: "h1" | "h2";
  "aria-label"?: string;
}) {
  const ref = useRef<HTMLHeadingElement | null>(null);

  useEffect(() => {
    const title = ref.current;
    if (!title) return;
    const wordEls = [...title.querySelectorAll<HTMLElement>(".scroll-word")];
    if (!wordEls.length) return;

    const reduceMq = window.matchMedia("(prefers-reduced-motion: reduce)");
    let current = 0;
    let target = 0;
    let raf = 0;
    let running = true;

    const readTarget = () => {
      const rect = title.getBoundingClientRect();
      const view = window.innerHeight || 1;
      return clamp((view * 0.58 - rect.top) / (view * 1.25), 0, 1);
    };

    const paint = (progress: number) => {
      wordEls.forEach((word, index) => {
        const start = (index / wordEls.length) * 0.72;
        const end = start + 0.42;
        const local = clamp((progress - start) / Math.max(end - start, 0.001), 0, 1);
        const eased = 1 - (1 - local) ** 2.2;
        word.style.setProperty("--word-dark", eased.toFixed(3));
      });
    };

    const tick = () => {
      if (!running) return;
      if (reduceMq.matches) {
        wordEls.forEach((w) => w.style.setProperty("--word-dark", "1"));
        return;
      }
      target = readTarget();
      current += (target - current) * 0.05;
      if (Math.abs(target - current) < 0.0005) current = target;
      paint(current);
      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    const onResize = () => {
      target = readTarget();
    };
    window.addEventListener("resize", onResize, { passive: true });

    return () => {
      running = false;
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
    };
  }, [words]);

  return (
    <Tag ref={ref} className={`about-scroll-title ${className}`.trim()} aria-label={ariaLabel}>
      {words.map((w, i) => (
        <span key={`${i}-${w}`} className="scroll-word">
          {w}
        </span>
      ))}
    </Tag>
  );
}
