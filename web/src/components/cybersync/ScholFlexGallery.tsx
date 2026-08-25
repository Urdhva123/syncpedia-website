"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FocusEvent,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import { ScholStepAnim, type ScholAnimKind } from "@/components/cybersync/ScholStepAnim";

export type ScholFlexPanel = {
  id: string;
  kind: ScholAnimKind;
  animLabel: string;
  step: string;
  title: string;
  desc: string;
  result?: boolean;
};

type Props = {
  pathClass: "is-path-gold" | "is-path-silver";
  ariaLabel: string;
  panels: ScholFlexPanel[];
};

function useFinePointer() {
  const [fine, setFine] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(hover: hover) and (pointer: fine)");
    const sync = () => setFine(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);
  return fine;
}

function useReducedMotion() {
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduce(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);
  return reduce;
}

/** Expanding flex gallery — equal panels → one expands, others compress. */
export function ScholFlexGallery({ pathClass, ariaLabel, panels }: Props) {
  const rowRef = useRef<HTMLOListElement>(null);
  const leaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const rafRef = useRef<number | null>(null);
  const targetParallax = useRef({ x: 0, y: 0 });
  const currentParallax = useRef({ x: 0, y: 0 });
  const activeRef = useRef<number | null>(null);
  const [active, setActive] = useState<number | null>(null);
  const finePointer = useFinePointer();
  const reduceMotion = useReducedMotion();

  const setActiveSafe = useCallback((idx: number | null) => {
    activeRef.current = idx;
    setActive(idx);
  }, []);

  const clearLeave = useCallback(() => {
    if (leaveTimer.current) {
      clearTimeout(leaveTimer.current);
      leaveTimer.current = null;
    }
  }, []);

  const tickParallax = useCallback(() => {
    rafRef.current = null;
    const row = rowRef.current;
    if (!row) return;
    const cur = currentParallax.current;
    const tgt = targetParallax.current;
    cur.x += (tgt.x - cur.x) * 0.12;
    cur.y += (tgt.y - cur.y) * 0.12;
    if (Math.abs(cur.x) < 0.05 && Math.abs(tgt.x) < 0.05) cur.x = 0;
    if (Math.abs(cur.y) < 0.05 && Math.abs(tgt.y) < 0.05) cur.y = 0;
    row.style.setProperty("--schol-px", `${cur.x.toFixed(2)}px`);
    row.style.setProperty("--schol-py", `${cur.y.toFixed(2)}px`);
    if (Math.abs(cur.x - tgt.x) > 0.08 || Math.abs(cur.y - tgt.y) > 0.08) {
      rafRef.current = requestAnimationFrame(tickParallax);
    }
  }, []);

  const queueParallax = useCallback(() => {
    if (reduceMotion || !finePointer) return;
    if (rafRef.current == null) rafRef.current = requestAnimationFrame(tickParallax);
  }, [finePointer, reduceMotion, tickParallax]);

  const collapse = useCallback(() => {
    setActiveSafe(null);
    targetParallax.current = { x: 0, y: 0 };
    queueParallax();
  }, [queueParallax, setActiveSafe]);

  const scheduleCollapse = useCallback(() => {
    clearLeave();
    leaveTimer.current = setTimeout(() => {
      leaveTimer.current = null;
      collapse();
    }, 80);
  }, [clearLeave, collapse]);

  const indexFromPointerX = useCallback((clientX: number) => {
    const row = rowRef.current;
    if (!row) return null;
    const items = row.querySelectorAll<HTMLElement>("[data-schol-panel]");
    if (!items.length) return null;
    for (let i = 0; i < items.length; i++) {
      const r = items[i]!.getBoundingClientRect();
      if (clientX >= r.left && clientX < r.right) return i;
    }
    let best = 0;
    let bestDist = Infinity;
    items.forEach((el, i) => {
      const r = el.getBoundingClientRect();
      const cx = r.left + r.width / 2;
      const d = Math.abs(clientX - cx);
      if (d < bestDist) {
        bestDist = d;
        best = i;
      }
    });
    return best;
  }, []);

  useEffect(() => {
    return () => {
      clearLeave();
      if (rafRef.current != null) cancelAnimationFrame(rafRef.current);
    };
  }, [clearLeave]);

  const onRowPointerMove = (e: PointerEvent<HTMLOListElement>) => {
    if (!finePointer) return;
    clearLeave();
    const idx = indexFromPointerX(e.clientX);
    if (idx != null && idx !== activeRef.current) setActiveSafe(idx);

    if (reduceMotion || activeRef.current == null) {
      targetParallax.current = { x: 0, y: 0 };
      queueParallax();
      return;
    }
    const row = rowRef.current;
    if (!row) return;
    const r = row.getBoundingClientRect();
    const nx = ((e.clientX - r.left) / Math.max(1, r.width)) * 2 - 1;
    const ny = ((e.clientY - r.top) / Math.max(1, r.height)) * 2 - 1;
    targetParallax.current = {
      x: Math.max(-1, Math.min(1, nx)) * 10,
      y: Math.max(-1, Math.min(1, ny)) * 8,
    };
    queueParallax();
  };

  const onRowPointerEnter = (e: PointerEvent<HTMLOListElement>) => {
    if (!finePointer) return;
    clearLeave();
    const idx = indexFromPointerX(e.clientX);
    if (idx != null) setActiveSafe(idx);
  };

  const onRowPointerLeave = () => {
    if (!finePointer) return;
    scheduleCollapse();
  };

  const onPanelClick = (index: number) => {
    if (finePointer) return;
    setActiveSafe(activeRef.current === index ? null : index);
  };

  const onPanelFocus = (index: number) => {
    clearLeave();
    setActiveSafe(index);
  };

  const onPanelBlur = (e: FocusEvent<HTMLLIElement>) => {
    const row = rowRef.current;
    const next = e.relatedTarget as Node | null;
    if (row && next && row.contains(next)) return;
    scheduleCollapse();
  };

  const onPanelKeyDown = (e: KeyboardEvent<HTMLLIElement>, index: number) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      setActiveSafe(activeRef.current === index ? null : index);
    } else if (e.key === "Escape") {
      e.preventDefault();
      collapse();
      (e.currentTarget as HTMLElement).blur();
    }
  };

  const hot = active != null;

  return (
    <ol
      ref={rowRef}
      className={`cs-schol-story cs-schol-flex ${pathClass}${hot ? " is-hot" : ""}${reduceMotion ? " is-reduced" : ""}`}
      aria-label={ariaLabel}
      onPointerEnter={onRowPointerEnter}
      onPointerMove={onRowPointerMove}
      onPointerLeave={onRowPointerLeave}
    >
      {panels.map((panel, index) => {
        const isActive = active === index;
        return (
          <li
            key={panel.id}
            data-schol-panel
            className={`${panel.result ? "is-result" : ""}${isActive ? " is-active" : ""}`}
            tabIndex={0}
            role="button"
            aria-expanded={hot ? isActive : false}
            aria-label={`${panel.step}: ${panel.title}`}
            onClick={() => onPanelClick(index)}
            onFocus={() => onPanelFocus(index)}
            onBlur={onPanelBlur}
            onKeyDown={(e) => onPanelKeyDown(e, index)}
          >
            <figure className="cs-schol-story-art">
              <div className="cs-schol-parallax" aria-hidden="true">
                <ScholStepAnim kind={panel.kind} label={panel.animLabel} />
              </div>
              <div className="cs-schol-story-label">
                <span className="cs-schol-story-step">{panel.step}</span>
                <strong>{panel.title}</strong>
                <p>{panel.desc}</p>
              </div>
            </figure>
          </li>
        );
      })}
    </ol>
  );
}
