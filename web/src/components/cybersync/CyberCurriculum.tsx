"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  MajorProgramFaceStack,
  MajorProgramLearners,
} from "@/components/courses/MajorProgramLearners";
import { MentorFace } from "@/components/site/MentorFace";
import type { MajorCurriculum, MajorWeek } from "@/data/major-programs";
import { getMajorProgram } from "@/data/major-programs";
import { useCyberBase } from "@/lib/cybersync/client";
import { cyberHref } from "@/lib/cybersync/paths";

const PROGRAM_SLUG = "cybersecurity-ethical-hacking-pro";

function parseWeekTitle(title: string): { index: string; display: string } {
  const m = title.match(/^Week\s+(\d+)\s*[—–:-]\s*(.+)$/i);
  if (m) {
    return {
      index: String(Number(m[1])).padStart(2, "0"),
      display: `Week ${m[1]}: ${m[2].trim()}`,
    };
  }
  return { index: "00", display: title };
}

function flattenWeeks(curriculum: MajorCurriculum): MajorWeek[] {
  return curriculum.months.flatMap((month) => month.weeks);
}

function WeekBody({ week }: { week: MajorWeek }) {
  return (
    <div className="cs-curr-body">
      {week.modules?.map((mod) => (
        <div key={mod.title} className="cs-curr-block">
          <p className="cs-curr-label">{mod.title}</p>
          <ul>
            {mod.bullets.map((b) => (
              <li key={b}>{b}</li>
            ))}
          </ul>
        </div>
      ))}
      {week.bullets?.length ? (
        <div className="cs-curr-block">
          <p className="cs-curr-label">Topics covered</p>
          <ul>
            {week.bullets.map((b) => (
              <li key={b}>{b}</li>
            ))}
          </ul>
        </div>
      ) : null}
      {week.labs?.map((lab) => (
        <p key={lab} className="cs-curr-lab">
          <strong>Lab:</strong> {lab}
        </p>
      ))}
      {week.projects?.map((project) => (
        <p key={project} className="cs-curr-lab">
          <strong>Project:</strong> {project}
        </p>
      ))}
      {week.deliverables?.length ? (
        <div className="cs-curr-block">
          <p className="cs-curr-label">Deliverables</p>
          <ul>
            {week.deliverables.map((d) => (
              <li key={d}>{d}</li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}

export function CyberCurriculum({ base: baseProp }: { base?: string }) {
  const hostBase = useCyberBase();
  const base = baseProp ?? hostBase;
  const h = (p: string) => cyberHref(p, base);
  const program = getMajorProgram(PROGRAM_SLUG);
  const firstId = program?.curricula[0]?.id || "foundation";
  const [selectedId, setSelectedId] = useState(firstId);

  useEffect(() => {
    const apply = () => {
      const hash = window.location.hash.replace(/^#/, "");
      if (hash.startsWith("track-") && program) {
        const id = hash.replace(/^track-/, "");
        if (program.curricula.some((c) => c.id === id)) setSelectedId(id);
      }
    };
    apply();
    window.addEventListener("hashchange", apply);
    return () => window.removeEventListener("hashchange", apply);
  }, [program]);

  const selected = useMemo(() => {
    if (!program) return null;
    return program.curricula.find((c) => c.id === selectedId) || program.curricula[0];
  }, [program, selectedId]);

  if (!program || !selected) {
    return (
      <section className="cs-section">
        <div className="cs-shell">
          <div className="cs-empty">
            <strong>Curriculum unavailable</strong>
            Could not load the Cybersecurity & Ethical Hacking program.
          </div>
        </div>
      </section>
    );
  }

  const weeks = flattenWeeks(selected);
  const isCehp = selected.id === "cehp";
  const saveInr = Math.max(0, selected.listPriceInr - selected.salePriceInr);
  const visualSrc = selected.visualPhoto || program.heroPhoto;

  const pickTrack = (id: string) => {
    setSelectedId(id);
    window.location.hash = `track-${id}`;
  };

  const learn = isCehp
    ? [
        "Ethical hacking methodology & authorized testing",
        "Recon, scanning, and vulnerability assessment",
        "Web, API, and enterprise attack surfaces",
        "Cloud & container security labs",
        "Professional reporting for stakeholders",
        "Hybrid online or offline practice",
      ]
    : [
        "Computer & networking fundamentals",
        "Linux / Windows hardening basics",
        "Python toolkit for security work",
        "Web & API defence labs",
        "Modern security & career prep",
        "Hybrid online or offline practice",
      ];

  const selectedIncludes = [
    { label: "Program", value: selected.label },
    { label: "Format", value: "Hybrid · Online or Offline" },
    { label: "Duration", value: selected.duration.replace(/^Duration:\s*/i, "") },
    {
      label: selected.liveLabs.toLowerCase().includes("lab hours") ? "Lab Hours" : "Live Labs",
      value: selected.liveLabs.replace(/^(Live Labs|Lab Hours):\s*/i, ""),
    },
    { label: "Projects", value: selected.projectsCount.replace(/^Projects:\s*/i, "") },
    { label: "Capstone", value: selected.capstone.replace(/^Capstone:\s*/i, "") },
    { label: "Price", value: `${selected.salePrice} (MRP ${selected.listPrice})` },
    { label: "Mentor", value: `${program.instructor.name} · ${program.instructor.company}` },
    { label: "Certificate", value: "Program completion" },
  ];

  return (
    <div className="cs-curr-full">
      <section className="cs-section">
        <div className="cs-shell">
          <p className="cs-kicker">Special programs</p>
          <h2>Choose your path</h2>
          <p className="cs-sub">
            Full curriculum from{" "}
            <a href="https://syncpedia.in/courses/cybersecurity-ethical-hacking-pro">
              Syncpedia Cybersecurity & Ethical Hacking
            </a>
            . Both tracks are hybrid (online or offline).
          </p>
          <div className="cs-grid-2 cs-curr-tracks">
            {program.curricula.map((c) => {
              const active = c.id === selected.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  className={`cs-card cs-track-card${active ? " is-active" : ""}`}
                  onClick={() => pickTrack(c.id)}
                >
                  <p className="cs-kicker" style={{ marginBottom: 8 }}>
                    {c.id === "cehp" ? "CEHP" : "Foundation"}
                    {active ? " · Selected" : ""}
                  </p>
                  <h3>{c.id === "cehp" ? "CEHP" : "Foundation Cybersecurity"}</h3>
                  <p>
                    {c.id === "cehp"
                      ? "Go deeper into ethical hacking labs."
                      : "Start strong with defence-first foundations."}
                  </p>
                  <p className="cs-sub" style={{ marginTop: 10 }}>
                    12 weeks · Hybrid · {c.id === "cehp" ? "80+ labs" : "50+ labs"}
                  </p>
                  <p style={{ marginTop: 12, fontWeight: 750 }}>
                    {c.salePrice}{" "}
                    <span style={{ textDecoration: "line-through", opacity: 0.55, fontWeight: 600 }}>
                      {c.listPrice}
                    </span>
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <section className="cs-shell cs-hero cs-curr-hero">
        <div>
          <p className="cs-kicker">Special programs · Hybrid · {program.hurryLabel}</p>
          <h1>{selected.label}</h1>
          <p className="cs-hero-lead">{selected.subtitle}</p>
          <p className="cs-hero-support">
            <strong style={{ color: "var(--cs-lime)", fontSize: "1.4rem" }}>{selected.salePrice}</strong>{" "}
            <span style={{ textDecoration: "line-through", opacity: 0.55 }}>{selected.listPrice}</span>
            {saveInr ? ` · Save ₹${saveInr.toLocaleString("en-IN")}` : ""}
          </p>
          <p className="cs-curr-mentor-inline">
            <MentorFace mentorId={program.instructor.id} size={48} variant="soft" alt="" />
            <span>
              Taught by <strong>{program.instructor.name}</strong> · {program.instructor.company}
            </span>
          </p>
          <MajorProgramFaceStack enrolledLabel={program.enrolled} />
          <div className="cs-hero-ctas">
            <Link className="cs-btn cs-btn-lime" href={h("/apply")}>
              Apply · {selected.salePrice}
            </Link>
            <a className="cs-btn cs-btn-ghost" href="#curriculum">
              View curriculum
            </a>
          </div>
        </div>
        <div className="cs-curr-media">
          <div className={`cs-curr-media-frame${isCehp ? " is-cehp" : ""}`}>
            <Image
              key={selected.id}
              src={visualSrc}
              alt={selected.label}
              width={1024}
              height={1024}
              priority
            />
          </div>
        </div>
      </section>

      <MajorProgramLearners />

      <section className="cs-section">
        <div className="cs-shell">
          <div className="cs-grid-2">
            <article className="cs-card">
              <h3>From ₹35,999</h3>
              <p>Foundation ₹35,999 · CEHP ₹38,999 — hurry prices.</p>
            </article>
            <article className="cs-card">
              <h3>Hybrid learning</h3>
              <p>Attend online or offline — your choice.</p>
            </article>
            <article className="cs-card">
              <h3>Ex-Amazon mentor</h3>
              <p>Learn with {program.instructor.name}.</p>
            </article>
            <article className="cs-card">
              <h3>{isCehp ? "80+ lab hours" : "50+ live labs"}</h3>
              <p>Practice safely in guided environments.</p>
            </article>
          </div>
        </div>
      </section>

      <section className="cs-section" id="curriculum">
        <div className="cs-shell cs-curr-layout">
          <div>
            <p className="cs-kicker">Selected program</p>
            <h2>{selected.label}</h2>
            <p className="cs-sub">{selected.subtitle}</p>
            <div className="cs-curr-tabs" role="tablist" aria-label="Program tracks">
              {program.curricula.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  role="tab"
                  aria-selected={c.id === selected.id}
                  className={`cs-curr-tab${c.id === selected.id ? " is-active" : ""}`}
                  onClick={() => pickTrack(c.id)}
                >
                  {c.id === "cehp" ? "CEHP" : "Foundation Level Cybersecurity Program"}
                </button>
              ))}
            </div>

            <p className="cs-kicker" style={{ marginTop: 28 }}>
              Syllabus
            </p>
            <h2>Curriculum overview</h2>
            <ul className="cs-curr-meta">
              <li>
                <strong>Duration:</strong> {selected.duration.replace(/^Duration:\s*/i, "")}
              </li>
              <li>
                <strong>Mode:</strong> Hybrid — online or offline
              </li>
              <li>
                <strong>
                  {selected.liveLabs.toLowerCase().includes("lab hours") ? "Lab Hours:" : "Live Labs:"}
                </strong>{" "}
                {selected.liveLabs.replace(/^(Live Labs|Lab Hours):\s*/i, "")}
              </li>
              <li>
                <strong>Projects:</strong> {selected.projectsCount.replace(/^Projects:\s*/i, "")}
              </li>
              <li>
                <strong>Capstone:</strong> {selected.capstone.replace(/^Capstone:\s*/i, "")}
              </li>
              <li>
                <strong>Price:</strong> {selected.salePrice}{" "}
                <span style={{ textDecoration: "line-through", opacity: 0.55 }}>{selected.listPrice}</span>
              </li>
            </ul>

            <div className="cs-curr-list">
              {weeks.map((week, i) => {
                const { index, display } = parseWeekTitle(week.title);
                const badge = index === "00" ? String(i + 1).padStart(2, "0") : index;
                return (
                  <details key={week.title} className="cs-curr-week" open={i === 0}>
                    <summary>
                      <span className="cs-curr-badge">{badge}</span>
                      <span>{display}</span>
                    </summary>
                    <WeekBody week={week} />
                  </details>
                );
              })}
            </div>

            {selected.handsOnLabs?.length ? (
              <div className="cs-curr-extra">
                <h3>Hands-on Labs</h3>
                <ul>
                  {selected.handsOnLabs.map((x) => (
                    <li key={x}>{x}</li>
                  ))}
                </ul>
              </div>
            ) : null}
            {selected.handsOnProjects?.length ? (
              <div className="cs-curr-extra">
                <h3>Portfolio Projects</h3>
                <ul>
                  {selected.handsOnProjects.map((x) => (
                    <li key={x}>{x}</li>
                  ))}
                </ul>
              </div>
            ) : null}
            {selected.toolsCovered?.length ? (
              <div className="cs-curr-extra">
                <h3>Tools Covered</h3>
                <ul>
                  {selected.toolsCovered.map((x) => (
                    <li key={x}>{x}</li>
                  ))}
                </ul>
              </div>
            ) : null}
            {selected.whatYouReceive?.length ? (
              <div className="cs-curr-extra">
                <h3>What Students Receive</h3>
                <ul>
                  {selected.whatYouReceive.map((x) => (
                    <li key={x}>{x}</li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>

          <aside className="cs-curr-side">
            <div className="cs-card cs-curr-enroll">
              <div className="cs-curr-side-thumb">
                <Image key={selected.id} src={visualSrc} alt={selected.label} width={320} height={320} />
              </div>
              <p style={{ margin: "10px 0 4px", fontWeight: 800, fontSize: "1.35rem" }}>
                {selected.salePrice}{" "}
                <span style={{ textDecoration: "line-through", opacity: 0.5, fontSize: "0.95rem", fontWeight: 600 }}>
                  {selected.listPrice}
                </span>
              </p>
              <p className="cs-sub" style={{ marginBottom: 12 }}>
                {program.hurryLabel} · {selected.label} · Hybrid
              </p>
              <Link className="cs-btn cs-btn-lime" href={h("/apply")} style={{ width: "100%", textAlign: "center" }}>
                Apply for cohort
              </Link>
              <a
                className="cs-btn cs-btn-ghost"
                href="https://syncpedia.in/courses/cybersecurity-ethical-hacking-pro"
                target="_blank"
                rel="noreferrer"
                style={{ width: "100%", textAlign: "center", marginTop: 8 }}
              >
                Open on Syncpedia
              </a>
              <h3 style={{ marginTop: 18 }}>This program includes</h3>
              <ul className="cs-curr-includes">
                {selectedIncludes.map((item) => (
                  <li key={item.label}>
                    <span>{item.label}</span>
                    <strong>{item.value}</strong>
                  </li>
                ))}
              </ul>
            </div>
          </aside>
        </div>
      </section>

      <section className="cs-section">
        <div className="cs-shell">
          <p className="cs-kicker">Skills</p>
          <h2>What you&apos;ll learn · {isCehp ? "CEHP" : "Foundation"}</h2>
          <div className="cs-grid-2">
            {learn.map((l) => (
              <article className="cs-card" key={l}>
                <h3>✓ {l}</h3>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="cs-section">
        <div className="cs-shell">
          <p className="cs-kicker">Audience</p>
          <h2>Who this program is for</h2>
          <div className="cs-grid-3">
            {program.audience.map((a) => (
              <article className="cs-card" key={a.title}>
                <h3>{a.title}</h3>
                <p>{a.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="cs-section">
        <div className="cs-shell">
          <p className="cs-kicker">After the program</p>
          <h2>You&apos;ll walk away ready</h2>
          <div className="cs-grid-2">
            {program.outcomes.map((o) => (
              <article className="cs-card" key={o}>
                <p>{o}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="cs-section">
        <div className="cs-shell">
          <p className="cs-kicker">Faculty</p>
          <h2>Your program mentor</h2>
          <article className="cs-card cs-curr-mentor-card">
            <MentorFace mentorId={program.instructor.id} size={96} variant="soft" alt="" />
            <div>
              <h3>{program.instructor.name}</h3>
              <p>
                {program.instructor.role} · {program.instructor.company}
              </p>
              <p style={{ marginTop: 10 }}>{program.instructor.bio}</p>
            </div>
          </article>
        </div>
      </section>

      <section className="cs-section">
        <div className="cs-shell cs-curr-cta">
          <h2>Ready for {isCehp ? "CEHP" : "Foundation Level Cybersecurity Program"}?</h2>
          <p className="cs-sub">
            Hybrid online or offline · {selected.salePrice} · mentored by {program.instructor.name}.
          </p>
          <div className="cs-hero-ctas">
            <Link className="cs-btn cs-btn-lime" href={h("/apply")}>
              Apply · {selected.salePrice}
            </Link>
            <a className="cs-btn cs-btn-ghost" href="#curriculum">
              Back to syllabus
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
