"use client";

import { useEffect, type RefObject } from "react";

/** Spotlight follows the pointer. The image itself does not tilt or slide. */
export function useHomePointerMotion(
  rootRef: RefObject<HTMLElement | null>,
  enabled: boolean,
) {
  useEffect(() => {
    const root = rootRef.current;
    if (!root || !enabled) return;
    if (window.matchMedia("(pointer: coarse)").matches) return;

    const resetCard = (el: HTMLElement) => {
      el.style.setProperty("--hex-lx", "50%");
      el.style.setProperty("--hex-ly", "50%");
    };

    const onMove = (event: PointerEvent) => {
      const hovered = (event.target as HTMLElement | null)?.closest?.("[data-tilt]") as HTMLElement | null;
      root.querySelectorAll<HTMLElement>("[data-tilt]").forEach((el) => {
        if (el !== hovered) {
          resetCard(el);
          return;
        }
        const r = el.getBoundingClientRect();
        const x = r.width ? ((event.clientX - r.left) / r.width) * 100 : 50;
        const y = r.height ? ((event.clientY - r.top) / r.height) * 100 : 50;
        el.style.setProperty("--hex-lx", `${x.toFixed(1)}%`);
        el.style.setProperty("--hex-ly", `${y.toFixed(1)}%`);
      });
    };

    const onLeave = () => {
      root.querySelectorAll<HTMLElement>("[data-tilt]").forEach(resetCard);
    };

    root.addEventListener("pointermove", onMove);
    root.addEventListener("pointerleave", onLeave);
    return () => {
      root.removeEventListener("pointermove", onMove);
      root.removeEventListener("pointerleave", onLeave);
      onLeave();
    };
  }, [rootRef, enabled]);
}
