"use client";

import Image from "next/image";
import { useEffect, useRef, type CSSProperties } from "react";

const JOURNEY = [
  {
    year: "2022",
    className: "green",
    title: "The Beginning",
    body: "We started as a small team with a bold vision: making quality online learning accessible to everyone. Our first courses focused on UI/UX design and development.",
    image: "/assets/journey/2022-team.png",
    alt: "Syncpedia founding team in the office",
    shape: "shape-a",
  },
  {
    year: "2023",
    className: "blue",
    title: "Early Growth",
    body: "Our platform gained traction as more learners joined. We introduced interactive lessons, quizzes, and project-based learning, ensuring students apply knowledge.",
    image: "/assets/journey/2023-learners.png",
    alt: "Learners attending a Syncpedia session",
    shape: "shape-b",
  },
  {
    year: "2024",
    className: "orange",
    title: "Expanding Our Reach",
    body: "We launched advanced courses and mentorship programs, attracting learners globally. Partnerships with industry experts strengthened our curriculum.",
    image: "/assets/journey/2024-culture.png",
    alt: "Syncpedia team celebrating together",
    shape: "shape-c",
  },
  {
    year: "2025",
    className: "brown",
    title: "A Global Platform",
    body: "Today, we empower thousands of learners worldwide. Our mission continues: to inspire, educate, and transform digital learning experiences for everyone, everywhere.",
    image: "/assets/journey/2025-collab.png",
    alt: "Team collaborating on Syncpedia projects",
    shape: "shape-d",
  },
] as const;

const JOURNEY_WORDS = [
  "From",
  "a",
  "small",
  "idea",
  "to",
  "a",
  "global",
  "platform,",
  "Our",
  "journey",
  "has",
  "transformed",
  "learning",
  "for",
  "everyone,",
  "everywhere,",
  "every",
  "Day.",
] as const;

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

/**
 * Sticky journey: title fills, then cards enter one-by-one from the right.
 * 2022 green first → 2023 blue → 2024 → 2025. Later cards stay hidden until their turn.
 */
export function AboutJourney() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const stickyRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const titleRef = useRef<HTMLHeadingElement | null>(null);

  useEffect(() => {
    const section = sectionRef.current;
    const sticky = stickyRef.current;
    const track = trackRef.current;
    const title = titleRef.current;
    if (!section || !sticky || !track) return;

    const cards = [...track.querySelectorAll<HTMLElement>(".journey-card")];
    const words = title ? [...title.querySelectorAll<HTMLElement>(".scroll-word")] : [];
    if (cards.length < 2) return;

    const reduceMq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const mobileMq = window.matchMedia("(max-width: 760px)");

    let current = 0;
    let target = 0;
    let raf = 0;
    let running = true;

    const readTarget = () => {
      if (mobileMq.matches) return 1;
      const rect = section.getBoundingClientRect();
      const total = Math.max(section.offsetHeight - sticky.offsetHeight, 1);
      return clamp(-rect.top / total, 0, 1);
    };

    const paintTitle = (progress: number) => {
      if (!words.length) return;
      const titleProgress = clamp(progress / 0.38, 0, 1);
      words.forEach((word, index) => {
        const start = (index / words.length) * 0.7;
        const end = start + 0.4;
        const local = clamp((titleProgress - start) / Math.max(end - start, 0.001), 0, 1);
        word.style.setProperty("--word-dark", (1 - (1 - local) ** 2.1).toFixed(3));
      });
    };

    const paintCards = (progress: number) => {
      const n = cards.length;
      const spans = Math.max(n - 1, 1);
      const cardWidth = cards[0]?.offsetWidth || track.clientWidth * 0.42;
      const trackW = track.clientWidth;

      if (mobileMq.matches) {
        cards.forEach((card) => {
          card.style.setProperty("--journey-x", "0px");
          card.style.setProperty("--journey-reveal", "1");
          card.classList.add("is-visible");
        });
        return;
      }

      // Title first, then sequential right → left reveals.
      const cardProgress = clamp((progress - 0.2) / 0.74, 0, 1);
      const endStep = Math.min((trackW - cardWidth) / spans, cardWidth * 0.62);
      // Enter from just off the right edge.
      const enterX = trackW + 28;
      // One full slice per card so the next stays hidden until this one lands.
      const slice = 1 / n;

      cards.forEach((card, index) => {
        const endX = endStep * index;
        const iStart = index * slice;
        const iLocal = clamp((cardProgress - iStart) / slice, 0, 1);
        const iEased = iLocal * iLocal * (3 - 2 * iLocal);

        if (cardProgress < iStart) {
          // Not this card's turn yet — fully hidden off-screen right.
          card.style.setProperty("--journey-x", `${enterX.toFixed(1)}px`);
          card.style.setProperty("--journey-reveal", "0");
          card.classList.remove("is-visible");
          return;
        }

        const x = enterX + (endX - enterX) * iEased;
        card.style.setProperty("--journey-x", `${x.toFixed(1)}px`);
        card.style.setProperty("--journey-reveal", iEased.toFixed(3));
        card.classList.toggle("is-visible", iEased > 0.02);
      });
    };

    const tick = () => {
      if (!running) return;
      target = readTarget();
      current += (target - current) * (reduceMq.matches || mobileMq.matches ? 1 : 0.085);
      if (Math.abs(target - current) < 0.0004) current = target;

      if (reduceMq.matches) {
        words.forEach((w) => w.style.setProperty("--word-dark", "1"));
        const trackW = track.clientWidth;
        const cardWidth = cards[0]?.offsetWidth || trackW * 0.42;
        const spans = Math.max(cards.length - 1, 1);
        const endStep = Math.min((trackW - cardWidth) / spans, cardWidth * 0.62);
        cards.forEach((c, i) => {
          c.style.setProperty("--journey-x", `${(endStep * i).toFixed(1)}px`);
          c.style.setProperty("--journey-reveal", "1");
          c.classList.add("is-visible");
        });
      } else {
        paintTitle(current);
        paintCards(current);
      }

      raf = requestAnimationFrame(tick);
    };

    const onResize = () => {
      target = readTarget();
    };

    raf = requestAnimationFrame(tick);
    window.addEventListener("resize", onResize, { passive: true });
    mobileMq.addEventListener("change", onResize);

    return () => {
      running = false;
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
      mobileMq.removeEventListener("change", onResize);
    };
  }, []);

  return (
    <section className="section about-journey" id="journey" ref={sectionRef}>
      <div className="journey-sticky" ref={stickyRef}>
        <div className="section-heading centered journey-heading reveal visible">
          <p className="script-label">Our Journey</p>
          <h2
            ref={titleRef}
            className="about-scroll-title journey-scroll-title"
            aria-label="From a small idea to a global platform, Our journey has transformed learning for everyone, everywhere, every Day."
          >
            {JOURNEY_WORDS.map((w, i) => (
              <span key={`${i}-${w}`} className="scroll-word">
                {w}
              </span>
            ))}
          </h2>
        </div>

        <div className="journey-track" ref={trackRef} aria-label="Syncpedia journey milestones">
          {JOURNEY.map((j, i) => (
            <article
              key={j.year}
              className={`journey-card ${j.className}`}
              style={{ ["--journey-index" as string]: i } as CSSProperties}
            >
              <div className="journey-top">
                <strong className="journey-year">{j.year}</strong>
                <div className={`journey-photo ${j.shape}`}>
                  <Image src={j.image} alt={j.alt} width={280} height={200} />
                </div>
              </div>
              <h3>{j.title}</h3>
              <p>{j.body}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
