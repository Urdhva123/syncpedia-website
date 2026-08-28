"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef } from "react";
import "@/styles/home-stories.css";

const AUTO_MS = 3500;

const QUOTES = [
  {
    name: "B.Karthikeya",
    role: "Full Stack Developer",
    src: "/assets/students/01-b-karthikeya-student.png",
    text: "Syncpedia transformed my learning journey. The courses are clear, interactive, and easy to follow.",
    tone: "gold",
    icon: "code",
  },
  {
    name: "Bhanu",
    role: "QA Engineer",
    src: "/assets/students/02-bhanu-student.png",
    text: "The certificate helped me land a better role and advance my professional career.",
    tone: "gold",
    icon: "gear",
  },
  {
    name: "C.Akash",
    role: "Data Analyst",
    src: "/assets/students/03-c-akash-student1.png",
    text: "Engaging lessons and real-world examples kept me motivated from the very first module.",
    tone: "blue",
    icon: "chart",
  },
  {
    name: "D.Avinash",
    role: "UI/UX Designer",
    src: "/assets/students/04-d-avinash-student1.png",
    text: "The quality and simplicity stand out most. It feels designed with learners in mind.",
    tone: "peach",
    icon: "pen",
  },
  {
    name: "Deva Raju",
    role: "Cloud Engineer",
    src: "/assets/students/05-deva-raju-student.png",
    text: "I use what I learn here at work every week. That practical focus makes the difference.",
    tone: "blue",
    icon: "cloud",
  },
  {
    name: "Dileep",
    role: "Digital Marketer",
    src: "/assets/students/06-dileep-student.png",
    text: "The mentors reply fast and actually care. My testing skills doubled within two months.",
    tone: "gold",
    icon: "bolt",
  },
] as const;

function RoleIcon({ name }: { name: (typeof QUOTES)[number]["icon"] }) {
  const common = { viewBox: "0 0 24 24", fill: "none" as const };
  if (name === "code") {
    return (
      <svg {...common}>
        <path d="M8 8 4 12l4 4M16 8l4 4-4 4M13 6l-2 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  if (name === "gear") {
    return (
      <svg {...common}>
        <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="2" />
        <path d="M12 3.5v2.2M12 18.3V21M3.5 12h2.2M18.3 12H21M6 6l1.6 1.6M16.4 16.4 18 18M6 18l1.6-1.6M16.4 7.6 18 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }
  if (name === "chart") {
    return (
      <svg {...common}>
        <path d="M5 19V9M10 19v-6M15 19V5M20 19v-8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }
  if (name === "pen") {
    return (
      <svg {...common}>
        <path d="M14 5.5 18.5 10 9 19.5H4.5V15L14 5.5Z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
      </svg>
    );
  }
  if (name === "cloud") {
    return (
      <svg {...common}>
        <path d="M7.5 17h10a3.5 3.5 0 0 0 .3-7 5 5 0 0 0-9.6-1.2A3.8 3.8 0 0 0 7.5 17Z" stroke="currentColor" strokeWidth="2" />
      </svg>
    );
  }
  return (
    <svg {...common}>
      <path d="M13 3 6 14h6l-1 7 7-11h-6l1-7Z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
    </svg>
  );
}

export function TestimonialsSection() {
  const trackRef = useRef<HTMLDivElement>(null);
  const hoverRef = useRef(false);
  const visibleRef = useRef(true);
  const holdUntil = useRef(0);

  const cardStep = (el: HTMLElement) => {
    const card = el.querySelector<HTMLElement>(".story-card");
    if (!card) return Math.min(320, el.clientWidth * 0.72);
    const gap = Number.parseFloat(getComputedStyle(el).columnGap || getComputedStyle(el).gap) || 16;
    return card.offsetWidth + gap;
  };

  const scrollBy = useCallback((dir: -1 | 1) => {
    const el = trackRef.current;
    if (!el) return;
    const step = cardStep(el);
    const max = Math.max(el.scrollWidth - el.clientWidth, 0);
    if (max < 8) return;
    let next = el.scrollLeft + dir * step;
    if (dir > 0 && next >= max - 12) next = 0;
    if (dir < 0 && next <= 12) next = max;
    el.scrollTo({ left: next, behavior: "smooth" });
  }, []);

  const pauseForUser = useCallback(() => {
    holdUntil.current = Date.now() + 6000;
  }, []);

  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;
    const section = el.closest("section");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");

    const pause = () => {
      hoverRef.current = true;
    };
    const resume = () => {
      hoverRef.current = false;
    };

    const id = window.setInterval(() => {
      if (hoverRef.current || Date.now() < holdUntil.current || !visibleRef.current || reduce.matches) {
        return;
      }
      scrollBy(1);
    }, AUTO_MS);

    const io = new IntersectionObserver(
      ([entry]) => {
        visibleRef.current = Boolean(entry?.isIntersecting);
      },
      { threshold: 0.25 },
    );
    if (section) io.observe(section);

    section?.addEventListener("mouseenter", pause);
    section?.addEventListener("mouseleave", resume);
    section?.addEventListener("focusin", pause);
    section?.addEventListener("focusout", resume);
    el.addEventListener("pointerdown", pauseForUser);
    el.addEventListener("wheel", pauseForUser, { passive: true });
    el.addEventListener("touchstart", pauseForUser, { passive: true });

    return () => {
      window.clearInterval(id);
      io.disconnect();
      section?.removeEventListener("mouseenter", pause);
      section?.removeEventListener("mouseleave", resume);
      section?.removeEventListener("focusin", pause);
      section?.removeEventListener("focusout", resume);
      el.removeEventListener("pointerdown", pauseForUser);
      el.removeEventListener("wheel", pauseForUser);
      el.removeEventListener("touchstart", pauseForUser);
    };
  }, [pauseForUser, scrollBy]);

  return (
    <section className="testimonials angled-yellow stories-pro">
      <div className="section-heading wide">
        <div>
          <p className="script-label dark-script">Success stories</p>
          <h2>What our learners say</h2>
          <p>Real growth, told by the people making it happen.</p>
        </div>
        <div className="stories-tools">
          <Link className="stories-all" href="/testimonypage">
            See all stories →
          </Link>
          <div className="slider-buttons">
            <button
              type="button"
              className="slider-prev"
              aria-label="Previous testimonials"
              onClick={() => {
                pauseForUser();
                scrollBy(-1);
              }}
            >
              ‹
            </button>
            <button
              type="button"
              className="slider-next"
              aria-label="Next testimonials"
              onClick={() => {
                pauseForUser();
                scrollBy(1);
              }}
            >
              ›
            </button>
          </div>
        </div>
      </div>
      <div className="testimonial-slider stories-track" id="testimonial-track" ref={trackRef}>
        {QUOTES.map((q) => (
          <article key={q.name} className={`story-card is-${q.tone}`}>
            <div className="story-art">
              <Image src={q.src} alt={q.name} fill sizes="280px" className="story-photo" />
              <span className="story-fan" aria-hidden="true" />
              <span className="story-hex" aria-hidden="true">
                <RoleIcon name={q.icon} />
              </span>
            </div>
            <div className="story-copy">
              <h3>{q.role}</h3>
              <p>{q.text}</p>
              <small>{q.name}</small>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
