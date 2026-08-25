"use client";

import { useEffect } from "react";

const SKIP = "a, button, input, select, textarea, label, option, [role='button']";

/** Click-and-drag to pan overflow areas (mouse). Touch/trackpad keep native scrolling. */
export function useDragScroll(selector = ".admin-table-wrap, .admin-drag-scroll") {
  useEffect(() => {
    let wrap: HTMLElement | null = null;
    let pointerId: number | null = null;
    let startX = 0;
    let startY = 0;
    let sl = 0;
    let st = 0;
    let moved = false;

    function canScroll(el: HTMLElement) {
      return el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1;
    }

    function down(e: PointerEvent) {
      if (e.pointerType !== "mouse" || e.button !== 0) return;
      const t = e.target as HTMLElement | null;
      if (!t || t.closest(SKIP)) return;
      const el = t.closest(selector) as HTMLElement | null;
      if (!el || !canScroll(el)) return;
      wrap = el;
      pointerId = e.pointerId;
      startX = e.clientX;
      startY = e.clientY;
      sl = el.scrollLeft;
      st = el.scrollTop;
      moved = false;
      try {
        el.setPointerCapture(e.pointerId);
      } catch {
        /* ignore */
      }
    }

    function move(e: PointerEvent) {
      if (!wrap || pointerId !== e.pointerId) return;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      if (!moved && dx * dx + dy * dy < 16) return;
      moved = true;
      wrap.classList.add("is-drag-scrolling");
      wrap.scrollLeft = sl - dx;
      wrap.scrollTop = st - dy;
      e.preventDefault();
    }

    function up(e: PointerEvent) {
      if (pointerId !== null && e.pointerId !== pointerId) return;
      if (wrap && pointerId !== null) {
        try {
          wrap.releasePointerCapture(pointerId);
        } catch {
          /* ignore */
        }
        wrap.classList.remove("is-drag-scrolling");
      }
      if (moved) {
        const block = (ev: Event) => {
          ev.preventDefault();
          ev.stopPropagation();
        };
        document.addEventListener("click", block, { capture: true, once: true });
        window.setTimeout(() => document.removeEventListener("click", block, true), 400);
      }
      wrap = null;
      pointerId = null;
      moved = false;
    }

    document.addEventListener("pointerdown", down);
    document.addEventListener("pointermove", move, { passive: false });
    document.addEventListener("pointerup", up);
    document.addEventListener("pointercancel", up);
    return () => {
      document.removeEventListener("pointerdown", down);
      document.removeEventListener("pointermove", move);
      document.removeEventListener("pointerup", up);
      document.removeEventListener("pointercancel", up);
    };
  }, [selector]);
}
