import { useEffect, useState } from "react";

const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#$%&";

export function useScramble(text: string, durationMs = 1200) {
  const [shown, setShown] = useState(text);
  const [locked, setLocked] = useState(true);

  useEffect(() => {
    const reduce =
      typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce || !text) {
      setShown(text);
      setLocked(true);
      return;
    }
    const chars = text.split("");
    const started = Date.now();
    setLocked(false);
    setShown(
      chars
        .map(() => GLYPHS[(Math.random() * GLYPHS.length) | 0]!)
        .join(""),
    );
    const tick = window.setInterval(() => {
      const elapsed = Date.now() - started;
      if (elapsed >= durationMs) {
        window.clearInterval(tick);
        setShown(text);
        setLocked(true);
        return;
      }
      const lockCount = Math.floor((elapsed / durationMs) * chars.length);
      setShown(
        chars
          .map((ch, i) => (i < lockCount ? ch : GLYPHS[(Math.random() * GLYPHS.length) | 0]!))
          .join(""),
      );
    }, 40);
    return () => window.clearInterval(tick);
  }, [text, durationMs]);

  return { shown, locked };
}
