"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { csFetch, useCyberBase } from "@/lib/cybersync/client";
import { cyberHref } from "@/lib/cybersync/paths";

const FALLBACK_STEPS = [
  "College visit / discovery",
  "Monthly cybersecurity entrance exam",
  "Score + individual leaderboard",
  "College leaderboard",
  "Scholarship (Top 6)",
  "Next 14-week CyberSync cohort",
  "3-person team",
  "Final capstone",
  "Top 2 teams → direct internship opportunity",
];

export default function HowItWorksPage() {
  const base = useCyberBase();
  const h = (p: string) => cyberHref(p, base);
  const [title, setTitle] = useState("How CyberSync works");
  const [subtitle, setSubtitle] = useState(
    "One cycle every month. Challenge → rank → scholarship → cohort → team → internship opportunity.",
  );
  const [steps, setSteps] = useState<string[]>(FALLBACK_STEPS);
  const [cta, setCta] = useState("Take the Challenge");

  useEffect(() => {
    void csFetch<{
      content: { howTitle?: string; howSubtitle?: string; howSteps?: string; howCta?: string };
    }>("/api/cybersync/content")
      .then((r) => {
        const c = r.content || {};
        if (c.howTitle) setTitle(c.howTitle);
        if (c.howSubtitle) setSubtitle(c.howSubtitle);
        if (c.howCta) setCta(c.howCta);
        if (c.howSteps) {
          const parsed = c.howSteps
            .split("\n")
            .map((x) => x.trim())
            .filter(Boolean);
          if (parsed.length) setSteps(parsed);
        }
      })
      .catch(() => undefined);
  }, []);

  return (
    <section className="cs-section">
      <div className="cs-shell">
        <h2>{title}</h2>
        <p className="cs-sub">{subtitle}</p>
        <div className="cs-grid-2">
          {steps.map((step, i) => (
            <article className="cs-card" key={`${i}-${step}`}>
              <h3>
                {String(i + 1).padStart(2, "0")} · {step}
              </h3>
            </article>
          ))}
        </div>
        <div className="cs-hero-ctas">
          <Link className="cs-btn cs-btn-lime" href={h("/challenge")}>
            {cta}
          </Link>
        </div>
      </div>
    </section>
  );
}
