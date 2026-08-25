"use client";

import { useEffect } from "react";

/**
 * Adds `.is-in` to `.p-reveal` / `.p-reveal-group` as they enter the viewport
 * so children can stagger in while the user scrolls.
 */
export function PartnerScrollReveal() {
  useEffect(() => {
    const targets = document.querySelectorAll<HTMLElement>(".p-reveal, .p-reveal-group");
    if (!targets.length) return;

    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.classList.add("is-in");
          io.unobserve(entry.target);
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -8% 0px" },
    );

    targets.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  return null;
}
