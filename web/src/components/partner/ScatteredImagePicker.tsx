"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import "./ScatteredImagePicker.css";

export type ScatteredImagePickerProps = {
  /** Real image URLs (6–10 recommended). */
  images: string[];
  /** Optional accessible labels matching images order. */
  labels?: string[];
  /** Auto-advance the focused image. Default true. */
  autoPlay?: boolean;
  /** Cycle interval in ms. Default 1000. */
  interval?: number;
  /** `"sequential"` (default) or `"random"`. */
  mode?: "sequential" | "random";
  /** Stage height in px. Default 420. */
  height?: number;
  className?: string;
};

type Slot = {
  /** Rotation locked once (−16° … +16°). */
  rot: number;
  /** Stage % left - oval ring around center (parent-relative). */
  left: number;
  /** Stage % top - oval ring around center (parent-relative). */
  top: number;
  /** Resting scale (0.9–1.1). */
  scale: number;
  /** Stack depth when not active. */
  z: number;
  /** Resting opacity 0.55–0.72. */
  opacity: number;
};

/**
 * Place every image on a clumsy oval ring that fills the stage.
 * Uses parent % for left/top (not transform %) so the collage actually
 * spreads across the full container instead of clustering in the middle.
 */
function buildSlots(count: number): Slot[] {
  const rots = [-14, 11, -8, 15, 9, -15, 6, -10, 13, -6];
  const scales = [1.05, 0.95, 1.08, 0.92, 1.02, 0.9, 1.1, 0.96, 1.0, 0.94];
  const opacities = [0.68, 0.62, 0.7, 0.58, 0.66, 0.64, 0.72, 0.6, 0.65, 0.63];
  const zs = [12, 14, 11, 13, 12, 15, 10, 13, 11, 12];

  return Array.from({ length: count }, (_, i) => {
    // Even oval spacing + small clumsy offset so it isn’t a perfect ellipse.
    const t = (i / count) * Math.PI * 2 - Math.PI / 2;
    const clumsy = ((i * 17) % 9) - 4; // -4…+4
    const rx = 40 + (i % 3) * 1.2; // horizontal radius % of stage
    const ry = 34 + (i % 2) * 2; // vertical radius % of stage
    const left = 50 + Math.cos(t) * rx + clumsy * 0.55;
    const top = 50 + Math.sin(t) * ry + ((i % 5) - 2) * 0.9;

    return {
      rot: rots[i % rots.length]!,
      left: Math.max(8, Math.min(92, left)),
      top: Math.max(10, Math.min(90, top)),
      scale: scales[i % scales.length]!,
      z: zs[i % zs.length]!,
      opacity: opacities[i % opacities.length]!,
    };
  });
}

function nextIndex(
  current: number,
  length: number,
  mode: "sequential" | "random",
): number {
  if (length <= 1) return 0;
  if (mode === "random") {
    let n = current;
    while (n === current) n = Math.floor(Math.random() * length);
    return n;
  }
  return (current + 1) % length;
}

/**
 * ScatteredImagePicker - oval collage filling the stage; one sharp center
 * photo, the rest blurred in fixed clumsy slots around the ring.
 */
export function ScatteredImagePicker({
  images,
  labels,
  autoPlay = true,
  interval = 1000,
  mode = "sequential",
  height = 420,
  className = "",
}: ScatteredImagePickerProps) {
  const list = images.filter(Boolean).slice(0, 10);
  const n = list.length;

  const slots = useMemo(() => buildSlots(n), [n]);

  const [active, setActive] = useState(0);
  const [inView, setInView] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);
  const resumeAt = useRef(0);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduceMotion(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => setInView(Boolean(e?.isIntersecting)),
      { threshold: 0.2, rootMargin: "40px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (active >= n && n > 0) setActive(0);
  }, [active, n]);

  useEffect(() => {
    if (!autoPlay || !inView || reduceMotion || n < 2) return;
    const ms = Math.max(800, Math.min(8000, interval));
    const id = window.setInterval(() => {
      if (Date.now() < resumeAt.current) return;
      setActive((cur) => nextIndex(cur, n, mode));
    }, ms);
    return () => window.clearInterval(id);
  }, [autoPlay, inView, reduceMotion, interval, mode, n]);

  const pick = (idx: number) => {
    setActive(idx);
    resumeAt.current = Date.now() + Math.max(interval, 1000) * 2;
  };

  if (n === 0) return null;

  return (
    <div
      ref={rootRef}
      className={`sip ${reduceMotion ? "sip--reduced" : ""} ${className}`.trim()}
      style={{ ["--sip-h" as string]: `${height}px` }}
      aria-label="Scattered image gallery"
    >
      <div className="sip__stage">
        {list.map((src, idx) => {
          const slot = slots[idx]!;
          const isActive = idx === active;
          const label = labels?.[idx] ?? `Photo ${idx + 1}`;

          return (
            <button
              key={`${src}-${idx}`}
              type="button"
              className={`sip__card ${isActive ? "sip__card--active" : "sip__card--rest"}`}
              style={{
                // left/top are % of the STAGE (parent), so the oval fills the box.
                left: isActive ? "50%" : `${slot.left}%`,
                top: isActive ? "50%" : `${slot.top}%`,
                ["--sip-rot" as string]: isActive ? "0deg" : `${slot.rot}deg`,
                ["--sip-scale" as string]: isActive ? "1.2" : String(slot.scale),
                ["--sip-opacity" as string]: isActive ? "1" : String(slot.opacity),
                ["--sip-z" as string]: isActive ? "80" : String(slot.z),
              }}
              aria-label={label}
              aria-current={isActive ? "true" : undefined}
              onClick={() => pick(idx)}
            >
              <img src={src} alt="" loading={idx < 3 ? "eager" : "lazy"} draggable={false} />
            </button>
          );
        })}
      </div>

      <div className="sip__dots" role="tablist" aria-label="Gallery photos">
        {list.map((src, idx) => (
          <button
            key={`dot-${src}-${idx}`}
            type="button"
            role="tab"
            aria-selected={idx === active}
            aria-label={labels?.[idx] ?? `Show photo ${idx + 1}`}
            className={`sip__dot ${idx === active ? "sip__dot--on" : ""}`}
            onClick={() => pick(idx)}
          />
        ))}
      </div>
    </div>
  );
}
