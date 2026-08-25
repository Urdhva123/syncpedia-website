import { useEffect, useRef, useState, type ReactNode } from "react";
import quizzesHoodedBg from "@/assets/quizzes-hooded-ring.png";
import gigsWarriorBg from "@/assets/earn-poster-gigs.png";
import dailyDropletBg from "@/assets/daily-droplet-bg.png";

export type EarnCinematicTab = "quizzes" | "gigs" | "daily";

export const EARN_TAB_BACKGROUNDS: Record<EarnCinematicTab, string> = {
  quizzes: quizzesHoodedBg,
  gigs: gigsWarriorBg,
  daily: dailyDropletBg,
};

const TITLES: Record<EarnCinematicTab, string> = {
  quizzes: "QUIZZES",
  gigs: "GIGS",
  daily: "DAILY",
};

const LIVE: Record<EarnCinematicTab, string> = {
  quizzes: "Quizzes tab loaded",
  gigs: "Gigs tab loaded",
  daily: "Daily tab loaded",
};

let preloaded = false;

export function preloadEarnTabBackgrounds() {
  if (preloaded || typeof window === "undefined") return;
  preloaded = true;
  for (const src of Object.values(EARN_TAB_BACKGROUNDS)) {
    const img = new Image();
    img.src = src;
  }
}

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mq.matches);
    const onChange = () => setReduced(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);
  return reduced;
}

const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#$%&";
const SCRAMBLE_MS = 1000;

function ScrambleTitle({ text }: { text: string }) {
  const [shown, setShown] = useState(() =>
    text
      .split("")
      .map(() => GLYPHS[(Math.random() * GLYPHS.length) | 0]!)
      .join(""),
  );
  const [locked, setLocked] = useState(false);

  useEffect(() => {
    const chars = text.split("");
    const started = Date.now();
    setLocked(false);
    const tick = window.setInterval(() => {
      const elapsed = Date.now() - started;
      if (elapsed >= SCRAMBLE_MS) {
        window.clearInterval(tick);
        setShown(text);
        setLocked(true);
        return;
      }
      const lockCount = Math.floor((elapsed / SCRAMBLE_MS) * chars.length);
      setShown(
        chars
          .map((ch, i) => (i < lockCount ? ch : GLYPHS[(Math.random() * GLYPHS.length) | 0]!))
          .join(""),
      );
    }, 40);
    return () => window.clearInterval(tick);
  }, [text]);

  return (
    <p
      className={"cine-tab-title" + (locked ? " is-locked" : " is-scrambling")}
      data-text={shown}
      aria-hidden
    >
      {shown}
    </p>
  );
}

type Props = {
  tab: EarnCinematicTab;
  backgroundImage: string;
  onComplete?: () => void;
  children: ReactNode;
};

export function CinematicTabIntro({ tab, backgroundImage, onComplete, children }: Props) {
  const reduced = usePrefersReducedMotion();
  const [done, setDone] = useState(false);
  const [kenDone, setKenDone] = useState(false);
  const [softScrim, setSoftScrim] = useState(false);
  const [live, setLive] = useState("");
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => {
    preloadEarnTabBackgrounds();
  }, []);

  useEffect(() => {
    setDone(false);
    setKenDone(false);
    setSoftScrim(false);
    setLive("");
    const introMs = reduced ? 200 : 1700;
    const softMs = reduced ? 200 : 1000;
    const kenMs = reduced ? 200 : 1200;
    const overlayTimer = window.setTimeout(() => {
      setDone(true);
      setLive(LIVE[tab]);
      onCompleteRef.current?.();
    }, introMs);
    const soften = window.setTimeout(() => setSoftScrim(true), softMs);
    const kenTimer = window.setTimeout(() => setKenDone(true), kenMs);
    return () => {
      window.clearTimeout(overlayTimer);
      window.clearTimeout(soften);
      window.clearTimeout(kenTimer);
    };
  }, [tab, reduced]);

  return (
    <div
      className={
        "cine-tab" +
        (done ? " is-done" : "") +
        (kenDone ? "" : " is-animating") +
        (reduced ? " is-reduced" : "")
      }
      data-tab={tab}
    >
      <div className="cine-tab-bg" aria-hidden>
        <img src={backgroundImage} alt="" className="cine-tab-bg-img" />
        <div className={"cine-tab-scrim" + (softScrim ? " is-soft" : "")} />
      </div>

      <div className={"cine-tab-content" + (done ? "" : " cine-tab-content--waiting")}>{children}</div>

      <div
        className="cine-tab-overlay"
        aria-hidden={done || reduced}
        role="presentation"
      >
        {reduced ? null : <ScrambleTitle text={TITLES[tab]} />}
      </div>

      <div className="sr-only" aria-live="polite">
        {live}
      </div>
    </div>
  );
}
