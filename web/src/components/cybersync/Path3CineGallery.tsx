"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
} from "react";

type Path3Stage = {
  id: string;
  indexLabel: string;
  title: string;
  desc: string;
  src?: string;
  alt?: string;
  result?: boolean;
  kicker?: string;
  bullets?: string[];
};

const PATH3_STAGES: Path3Stage[] = [
  {
    id: "train",
    indexLabel: "01",
    title: "3.5 months training",
    desc: "Selected students join the CyberSync program and start the full 3.5-month training journey.",
    src: "/assets/cybersync/scholarship/p3-step1-train.jpg?v=6",
    alt: "Students in CyberSync training session",
  },
  {
    id: "team",
    indexLabel: "02",
    title: "Team of 2–3",
    desc: "We place you in a small team for the whole program so you learn and ship work together.",
    src: "/assets/cybersync/scholarship/p3-step2-team.jpg?v=6",
    alt: "Small team collaborating on laptops",
  },
  {
    id: "mentor",
    indexLabel: "03",
    title: "Mentor connection",
    desc: "Each team is linked with a mentor for guidance, reviews, and real-world feedback.",
    src: "/assets/cybersync/scholarship/p3-step3-mentor.jpg?v=6",
    alt: "Mentor leading a whiteboard session with the team",
  },
  {
    id: "tasks",
    indexLabel: "04",
    title: "Real-time tasks & issue solving",
    desc: "Live projects, deadlines, and problems you solve with your team — the way real work happens.",
    src: "/assets/cybersync/scholarship/p3-step4-tasks.jpg?v=6",
    alt: "Team working through live tasks in the office",
  },
  {
    id: "exam",
    indexLabel: "05",
    title: "Final assessment",
    desc: "End-of-program test for everyone in training — this decides your internship unlock.",
    src: "/assets/cybersync/scholarship/p3-step5-exam.jpg?v=6",
    alt: "Students focused during final assessment",
  },
  {
    id: "result",
    indexLabel: "06",
    title: "Score 70%+ → internship",
    desc: "Pass the end-of-program test, hit 70% or more, and unlock your internship seat.",
    result: true,
    kicker: "Discover more",
    bullets: ["Pass the end-of-program test", "Hit 70% or more", "Unlock your internship seat"],
  },
];

const FLIP_MS = 820;
const COPY_MS = 420;
const EASE = "cubic-bezier(0.65, 0, 0.35, 1)";

function preload(src: string) {
  const img = new Image();
  img.src = src;
}

const PREVIEW_CELLS = [
  { col: 2, row: 1, mcol: 1, mrow: 3, mspan: 1 },
  { col: 1, row: 2, mcol: 2, mrow: 3, mspan: 1 },
  { col: 2, row: 2, mcol: 1, mrow: 4, mspan: 1 },
  { col: 1, row: 3, mcol: 2, mrow: 4, mspan: 1 },
  { col: 2, row: 3, mcol: 1, mrow: 5, mspan: 2 },
] as const;

function previewSlots(activeIndex: number) {
  const slots = new Map<string, { slot: number; col: number; row: number; mcol: number; mrow: number; mspan: number }>();
  let slot = 0;
  PATH3_STAGES.forEach((stage, i) => {
    if (i === activeIndex) return;
    const cell = PREVIEW_CELLS[slot]!;
    slots.set(stage.id, { slot, ...cell });
    slot += 1;
  });
  return slots;
}

function ArrowIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M7 17L17 7M17 7H9M17 7V15"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Interactive Path 3 gallery: one cinematic hero, remaining stages as previews that exchange roles. */
export function Path3CineGallery() {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLUListElement | null>(null);
  const firstRects = useRef<Map<string, DOMRect> | null>(null);
  const anims = useRef<Animation[]>([]);
  const copyTimer = useRef(0);
  const busyTimer = useRef(0);
  const rafRef = useRef(0);
  const pointerTarget = useRef({ x: 0, y: 0 });
  const pointerCur = useRef({ x: 0, y: 0 });

  const [activeIndex, setActiveIndex] = useState(0);
  const [shownIndex, setShownIndex] = useState(0);
  const [inView, setInView] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);
  const [finePointer, setFinePointer] = useState(false);
  const [busy, setBusy] = useState(false);

  const shown = PATH3_STAGES[shownIndex]!;
  const slots = previewSlots(activeIndex);

  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const pointer = window.matchMedia("(hover: hover) and (pointer: fine)");
    const sync = () => {
      setReduceMotion(motion.matches);
      setFinePointer(pointer.matches);
    };
    sync();
    motion.addEventListener("change", sync);
    pointer.addEventListener("change", sync);
    return () => {
      motion.removeEventListener("change", sync);
      pointer.removeEventListener("change", sync);
    };
  }, []);

  useEffect(() => {
    PATH3_STAGES.forEach((stage) => {
      if (stage.src) preload(stage.src);
    });
  }, []);

  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    if (reduceMotion) {
      setInView(true);
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) setInView(true);
      },
      { threshold: 0.22, rootMargin: "0px 0px -8% 0px" },
    );
    io.observe(el);
    const failSafe = window.setTimeout(() => setInView(true), 1400);
    return () => {
      io.disconnect();
      window.clearTimeout(failSafe);
    };
  }, [reduceMotion]);

  const applyParallax = useCallback(() => {
    const el = rootRef.current;
    if (!el) return;
    el.style.setProperty("--mx", `${pointerCur.current.x.toFixed(2)}px`);
    el.style.setProperty("--my", `${pointerCur.current.y.toFixed(2)}px`);
  }, []);

  const tickParallax = useCallback(() => {
    const t = pointerTarget.current;
    const c = pointerCur.current;
    c.x += (t.x - c.x) * 0.1;
    c.y += (t.y - c.y) * 0.1;
    if (Math.abs(c.x) < 0.08 && Math.abs(t.x) < 0.08) c.x = 0;
    if (Math.abs(c.y) < 0.08 && Math.abs(t.y) < 0.08) c.y = 0;
    applyParallax();
    if (Math.abs(c.x - t.x) > 0.08 || Math.abs(c.y - t.y) > 0.08) {
      rafRef.current = requestAnimationFrame(tickParallax);
    } else {
      rafRef.current = 0;
    }
  }, [applyParallax]);

  const queueParallax = useCallback(() => {
    if (reduceMotion || !finePointer) return;
    if (!rafRef.current) rafRef.current = requestAnimationFrame(tickParallax);
  }, [finePointer, reduceMotion, tickParallax]);

  useEffect(
    () => () => {
      window.clearTimeout(copyTimer.current);
      window.clearTimeout(busyTimer.current);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      anims.current.forEach((a) => a.cancel());
    },
    [],
  );

  useLayoutEffect(() => {
    const first = firstRects.current;
    firstRects.current = null;
    const stage = stageRef.current;
    if (!first || !stage || reduceMotion) return;

    anims.current.forEach((a) => a.cancel());
    anims.current = [];

    const cards = stage.querySelectorAll<HTMLElement>("[data-p3-id]");
    cards.forEach((el) => {
      el.style.transform = "";
      el.style.transformOrigin = "top left";
    });

    cards.forEach((el) => {
      const id = el.dataset.p3Id;
      if (!id) return;
      const prev = first.get(id);
      if (!prev) return;
      const next = el.getBoundingClientRect();
      const dx = prev.left - next.left;
      const dy = prev.top - next.top;
      const sx = prev.width / Math.max(1, next.width);
      const sy = prev.height / Math.max(1, next.height);
      if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5 && Math.abs(sx - 1) < 0.01 && Math.abs(sy - 1) < 0.01) {
        return;
      }
      const animation = el.animate(
        [
          { transform: `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})` },
          { transform: "none" },
        ],
        { duration: FLIP_MS, easing: EASE, fill: "both" },
      );
      animation.onfinish = () => {
        el.style.transform = "";
        animation.cancel();
      };
      anims.current.push(animation);
    });
  }, [activeIndex, reduceMotion]);

  const goTo = (index: number) => {
    if (index === activeIndex || index < 0 || index >= PATH3_STAGES.length) return;
    const stage = stageRef.current;
    if (stage && !reduceMotion) {
      const map = new Map<string, DOMRect>();
      stage.querySelectorAll<HTMLElement>("[data-p3-id]").forEach((el) => {
        const id = el.dataset.p3Id;
        if (id) map.set(id, el.getBoundingClientRect());
      });
      firstRects.current = map;
    }
    setActiveIndex(index);
    window.clearTimeout(copyTimer.current);
    window.clearTimeout(busyTimer.current);
    if (reduceMotion) {
      setShownIndex(index);
      setBusy(false);
      return;
    }
    setBusy(true);
    copyTimer.current = window.setTimeout(() => setShownIndex(index), COPY_MS);
    busyTimer.current = window.setTimeout(() => setBusy(false), FLIP_MS);
  };

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!finePointer || reduceMotion || e.pointerType !== "mouse") return;
    const box = rootRef.current?.getBoundingClientRect();
    if (!box?.width || !box.height) return;
    pointerTarget.current = {
      x: (((e.clientX - box.left) / box.width) * 2 - 1) * 12,
      y: (((e.clientY - box.top) / box.height) * 2 - 1) * 8,
    };
    queueParallax();
  };

  const onPointerLeave = () => {
    pointerTarget.current = { x: 0, y: 0 };
    queueParallax();
  };

  const onStageKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowRight" || e.key === "ArrowDown") {
      e.preventDefault();
      goTo((activeIndex + 1) % PATH3_STAGES.length);
    }
    if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
      e.preventDefault();
      goTo((activeIndex - 1 + PATH3_STAGES.length) % PATH3_STAGES.length);
    }
  };

  return (
    <div
      ref={rootRef}
      className={`cs-p3-cine${inView ? " is-in" : ""}${reduceMotion ? " is-reduced" : ""}${busy ? " is-busy" : ""}`}
      tabIndex={0}
      onPointerMove={onPointerMove}
      onPointerLeave={onPointerLeave}
      onKeyDown={onStageKeyDown}
    >
      <aside className="cs-p3-cine-info">
        <div>
          <span className="cs-p3-cine-pill">70%+</span>
          <h3>Training → internship</h3>
          <p>
            After you get a scholarship seat: train for 3.5 months, then score <b>70%+</b> in the final test to unlock
            internship.
          </p>
        </div>
        <div className="cs-p3-cine-info-foot">
          <span>3.5 months</span>
          <i className="cs-p3-cine-orb is-dark">
            <ArrowIcon />
          </i>
        </div>
      </aside>

      <ul
        ref={stageRef}
        className="cs-p3-cine-stage"
        aria-label="Training to internship process"
      >
        {PATH3_STAGES.map((stage, index) => {
          const hero = index === activeIndex;
          const cell = slots.get(stage.id);
          return (
            <li
              key={stage.id}
              data-p3-id={stage.id}
              className={`cs-p3-cine-card${hero ? " is-hero" : " is-preview"}${stage.result ? " is-result" : ""}`}
              style={
                {
                  ["--col" as string]: cell?.col ?? 1,
                  ["--row" as string]: cell?.row ?? 1,
                  ["--mcol" as string]: cell?.mcol ?? 1,
                  ["--mrow" as string]: cell?.mrow ?? 3,
                  ["--mspan" as string]: cell?.mspan ?? 1,
                  ["--enter" as string]: hero ? 1 : 2 + (cell?.slot ?? 0),
                } as CSSProperties
              }
            >
              <button
                type="button"
                className="cs-p3-cine-hit"
                tabIndex={hero ? -1 : 0}
                aria-pressed={hero}
                aria-current={hero ? "true" : undefined}
                aria-label={`${stage.indexLabel}: ${stage.title}`}
                onClick={() => goTo(index)}
              >
                <div className="cs-p3-cine-photo">
                  {stage.src ? (
                    <picture>
                      <source
                        srcSet={stage.src.replace(".jpg", ".webp")}
                        type="image/webp"
                      />
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={stage.src} alt={stage.alt || ""} width={1440} height={1440} />
                    </picture>
                  ) : (
                    <div className="cs-p3-cine-void" aria-hidden="true">
                      <span>70%+</span>
                    </div>
                  )}
                </div>
                <div className="cs-p3-cine-foot">
                  <div>
                    <span>{stage.indexLabel}</span>
                    <strong>{stage.title}</strong>
                  </div>
                  <i className="cs-p3-cine-orb">
                    <ArrowIcon />
                  </i>
                </div>
              </button>
              {hero ? (
                <>
                  <div className="cs-p3-cine-copy" key={shown.id}>
                    <p className="cs-p3-cine-kicker">{shown.kicker || `Stage ${shown.indexLabel}`}</p>
                    <h4>{shown.title}</h4>
                    <p className="cs-p3-cine-lead">{shown.desc}</p>
                    {shown.bullets?.length ? (
                      <ul>
                        {shown.bullets.map((line) => (
                          <li key={line}>{line}</li>
                        ))}
                      </ul>
                    ) : null}
                  </div>
                  <div className="cs-p3-cine-nav">
                    <button
                      type="button"
                      aria-label="Previous stage"
                      onClick={(e) => {
                        e.stopPropagation();
                        goTo((activeIndex - 1 + PATH3_STAGES.length) % PATH3_STAGES.length);
                      }}
                    >
                      <svg viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M15 6L9 12L15 18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                      </svg>
                    </button>
                    <button
                      type="button"
                      aria-label="Next stage"
                      onClick={(e) => {
                        e.stopPropagation();
                        goTo((activeIndex + 1) % PATH3_STAGES.length);
                      }}
                    >
                      <svg viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M9 6L15 12L9 18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                      </svg>
                    </button>
                  </div>
                </>
              ) : null}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
