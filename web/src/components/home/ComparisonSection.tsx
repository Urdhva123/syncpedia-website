"use client";

import { useState } from "react";
import "@/styles/home-motion.css";
import "@/styles/home-compare.css";

const ROWS = [
  {
    topic: "Setup",
    typical: "Complex setup and confusing pathways",
    syncpedia: "Start in minutes with no setup",
  },
  {
    topic: "Access",
    typical: "Limited, one-size-fits-all learning",
    syncpedia: "Connect with learners worldwide",
  },
  {
    topic: "Pricing",
    typical: "Extra charges for essential features",
    syncpedia: "Clear plans with no hidden fees",
  },
  {
    topic: "Certificates",
    typical: "Certificates sold separately",
    syncpedia: "Certificates included with pathways",
  },
  {
    topic: "Content",
    typical: "Generic content with little guidance",
    syncpedia: "Practical courses built by experts",
  },
  {
    topic: "Practice",
    typical: "Passive videos and low interaction",
    syncpedia: "Projects, live sessions, and community",
  },
  {
    topic: "Support",
    typical: "Slow or unavailable support",
    syncpedia: "A responsive learner support team",
  },
] as const;

function TopicIcon({ topic }: { topic: string }) {
  const common = { viewBox: "0 0 24 24", fill: "none" as const };
  if (topic === "Setup") {
    return (
      <svg {...common}>
        <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="2" />
        <path d="M12 3v2.2M12 18.8V21M3 12h2.2M18.8 12H21M5.6 5.6l1.6 1.6M16.8 16.8l1.6 1.6M5.6 18.4l1.6-1.6M16.8 7.2l1.6-1.6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }
  if (topic === "Access") {
    return (
      <svg {...common}>
        <circle cx="12" cy="12" r="8" stroke="currentColor" strokeWidth="2" />
        <path d="M4 12h16M12 4c2.6 2.4 4 5.1 4 8s-1.4 5.6-4 8c-2.6-2.4-4-5.1-4-8s1.4-5.6 4-8Z" stroke="currentColor" strokeWidth="2" />
      </svg>
    );
  }
  if (topic === "Pricing") {
    return (
      <svg {...common}>
        <path d="M4 10.5 13.5 4l6.5 6.5L11 20.5 4 13.5v-3Z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
        <circle cx="9" cy="9" r="1.4" fill="currentColor" />
      </svg>
    );
  }
  if (topic === "Certificates") {
    return (
      <svg {...common}>
        <rect x="5" y="4" width="14" height="11" rx="2" stroke="currentColor" strokeWidth="2" />
        <path d="M9 15v5l3-1.6L15 20v-5" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
      </svg>
    );
  }
  if (topic === "Content") {
    return (
      <svg {...common}>
        <path d="M6 5h9a3 3 0 0 1 3 3v11H8a2 2 0 0 1-2-2V5Z" stroke="currentColor" strokeWidth="2" />
        <path d="M9 9h6M9 13h4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }
  if (topic === "Practice") {
    return (
      <svg {...common}>
        <path d="M8 7.5v9l8-4.5-8-4.5Z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
      </svg>
    );
  }
  return (
    <svg {...common}>
      <path d="M5 16.5V10a7 7 0 0 1 14 0v6.5" stroke="currentColor" strokeWidth="2" />
      <path d="M5 16.5h3V21H5v-4.5ZM16 16.5h3V21h-3v-4.5Z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
    </svg>
  );
}

export function ComparisonSection() {
  const [hot, setHot] = useState<number | null>(null);

  return (
    <section className="section comparison-section comparison-pro" id="compare">
      <div className="section-heading centered reveal visible">
        <p className="script-label">Comparison</p>
        <h2>
          Why Syncpedia <span className="hex-mark">outshines</span> the rest
        </h2>
        <p>Every lesson is hands-on, mentor-led, and built for real careers.</p>
      </div>

      <div className="cmp-arena" onMouseLeave={() => setHot(null)}>
        <div className="cmp-bridge" aria-hidden="true">
          <span className="cmp-flag is-con">
            <svg viewBox="0 0 24 24" fill="none">
              <path d="M14.5 6 9 12l5.5 6" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            Challenges
          </span>
          <span className="cmp-vs">
            <strong>VS</strong>
          </span>
          <span className="cmp-flag is-pro">
            Solutions
            <svg viewBox="0 0 24 24" fill="none">
              <path d="M9.5 6 15 12l-5.5 6" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
        </div>

        <div className="cmp-heads">
          <header className="cmp-head is-con">
            <small>Typical platform</small>
            <p>The gap most learners hit</p>
          </header>
          <span className="cmp-heads-gap" aria-hidden="true" />
          <header className="cmp-head is-pro">
            <small>Syncpedia</small>
            <p>The matching way through</p>
          </header>
        </div>

        <ol className="cmp-pairs">
          {ROWS.map((row, i) => (
            <li
              key={row.topic}
              className={`cmp-pair${hot === i ? " is-hot" : ""}`}
              onMouseEnter={() => setHot(i)}
              onFocus={() => setHot(i)}
              tabIndex={0}
            >
              <div className="cmp-side is-con">
                <span className="cmp-mark is-no" aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none">
                    <path d="M7 7l10 10M17 7 7 17" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
                  </svg>
                </span>
                <span>{row.typical}</span>
              </div>
              <div className="cmp-spine">
                <span className="cmp-topic">
                  <TopicIcon topic={row.topic} />
                </span>
                <small>
                  {String(i + 1).padStart(2, "0")} · {row.topic}
                </small>
              </div>
              <div className="cmp-side is-pro">
                <span className="cmp-mark is-ok" aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none">
                    <path
                      d="M5 12.5 9.5 17 19 7.5"
                      stroke="currentColor"
                      strokeWidth="2.6"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </span>
                <span>{row.syncpedia}</span>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
