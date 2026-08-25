"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { BuyCourseButton } from "@/components/checkout/BuyCourseButton";
import { CourseCard } from "@/components/courses/CoursesCatalog";
import {
  MajorProgramFaceStack,
  MajorProgramLearners,
} from "@/components/courses/MajorProgramLearners";
import { DetailLeadCtas } from "@/components/courses/DetailLeadCtas";
import { CourseInterestForm } from "@/components/courses/CourseInterestForm";
import { CourseViewContent } from "@/components/courses/CourseViewContent";
import { MentorFace } from "@/components/site/MentorFace";
import type { Course } from "@/data/courses";
import type { MajorCurriculum, MajorProgram, MajorWeek } from "@/data/major-programs";
import { studentsUrl } from "@/lib/site";

function parseWeekTitle(title: string): { index: string; display: string } {
  const m = title.match(/^Week\s+(\d+)\s*[—–:-]\s*(.+)$/i);
  if (m) {
    const n = Number(m[1]);
    return {
      index: String(n).padStart(2, "0"),
      display: `Week ${n}: ${m[2].trim()}`,
    };
  }
  return { index: "00", display: title };
}

function flattenWeeks(curriculum: MajorCurriculum): MajorWeek[] {
  return curriculum.months.flatMap((month) => month.weeks);
}

function WeekAccordionBody({ week }: { week: MajorWeek }) {
  return (
    <div className="curriculum-body">
      {week.modules?.map((mod) => (
        <div key={mod.title} className="curriculum-topics">
          <p className="curriculum-topics-label">{mod.title}</p>
          <ul>
            {mod.bullets.map((b) => (
              <li key={b}>{b}</li>
            ))}
          </ul>
        </div>
      ))}
      {week.bullets?.length ? (
        <div className="curriculum-topics">
          <p className="curriculum-topics-label">Topics covered</p>
          <ul>
            {week.bullets.map((b) => (
              <li key={b}>{b}</li>
            ))}
          </ul>
        </div>
      ) : null}
      {week.labs?.length
        ? week.labs.map((lab) => (
            <p key={lab} className="curriculum-lab">
              <strong>Lab:</strong> {lab}
            </p>
          ))
        : null}
      {week.projects?.length
        ? week.projects.map((project) => (
            <p key={project} className="curriculum-lab">
              <strong>Project:</strong> {project}
            </p>
          ))
        : null}
      {week.deliverables?.length ? (
        <div className="curriculum-topics">
          <p className="curriculum-topics-label">Deliverables</p>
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

function TrackCurriculum({ curriculum }: { curriculum: MajorCurriculum }) {
  const weeks = flattenWeeks(curriculum);

  return (
    <div id="curriculum">
      <ul className="major-program-curr-meta major-program-curr-meta--detail">
        <li>
          <strong>Duration:</strong> {curriculum.duration.replace(/^Duration:\s*/i, "")}
        </li>
        <li>
          <strong>Mode:</strong> Hybrid — online or offline
        </li>
        <li>
          <strong>{curriculum.liveLabs.toLowerCase().includes("lab hours") ? "Lab Hours:" : "Live Labs:"}</strong>{" "}
          {curriculum.liveLabs.replace(/^(Live Labs|Lab Hours):\s*/i, "")}
        </li>
        <li>
          <strong>Projects:</strong> {curriculum.projectsCount.replace(/^Projects:\s*/i, "")}
        </li>
        <li>
          <strong>Capstone:</strong> {curriculum.capstone.replace(/^Capstone:\s*/i, "")}
        </li>
        <li>
          <strong>Price:</strong> {curriculum.salePrice}{" "}
          <span className="major-price-list">{curriculum.listPrice}</span>
        </li>
      </ul>

      <div className="curriculum">
        {weeks.map((week, i) => {
          const { index, display } = parseWeekTitle(week.title);
          const badge = index === "00" ? String(i + 1).padStart(2, "0") : index;
          return (
            <details key={week.title} open={i === 0}>
              <summary>
                <span className="curriculum-index">{badge}</span>
                <span className="curriculum-title">{display}</span>
              </summary>
              <WeekAccordionBody week={week} />
            </details>
          );
        })}
      </div>

      {(curriculum.handsOnLabs?.length ||
        curriculum.handsOnProjects?.length ||
        curriculum.toolsCovered?.length ||
        curriculum.whatYouReceive?.length) && (
        <div className="major-curr-extras" style={{ marginTop: 22 }}>
          {curriculum.handsOnLabs?.length ? (
            <div className="major-curr-subsection">
              <h4>Hands-on Labs</h4>
              <ul>
                {curriculum.handsOnLabs.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            </div>
          ) : null}
          {curriculum.handsOnProjects?.length ? (
            <div className="major-curr-subsection">
              <h4>Portfolio Projects</h4>
              <ul>
                {curriculum.handsOnProjects.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            </div>
          ) : null}
          {curriculum.toolsCovered?.length ? (
            <div className="major-curr-subsection">
              <h4>Tools Covered</h4>
              <ul>
                {curriculum.toolsCovered.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            </div>
          ) : null}
          {curriculum.whatYouReceive?.length ? (
            <div className="major-curr-subsection">
              <h4>What Students Receive</h4>
              <ul>
                {curriculum.whatYouReceive.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}

/** One page for both special programs — banner lands here. */
export function MajorProgramDetailView({
  program,
  related,
  initialCurriculumId,
}: {
  program: MajorProgram;
  related: Course[];
  initialCurriculumId?: string;
  landOnDetail?: boolean;
}) {
  const firstId = program.curricula[0]?.id || "";
  const [selectedId, setSelectedId] = useState(initialCurriculumId || firstId);

  useEffect(() => {
    const apply = () => {
      const hash = window.location.hash.replace(/^#/, "");
      if (hash.startsWith("track-")) {
        const id = hash.replace(/^track-/, "");
        if (program.curricula.some((c) => c.id === id)) setSelectedId(id);
      }
    };
    apply();
    window.addEventListener("hashchange", apply);
    return () => window.removeEventListener("hashchange", apply);
  }, [program.curricula]);

  const selected = useMemo(
    () => program.curricula.find((c) => c.id === selectedId) || program.curricula[0],
    [program.curricula, selectedId],
  );

  const saveInr = selected.listPriceInr - selected.salePriceInr;
  const isCehp = selected.id === "cehp";

  const selectedIncludes = useMemo(
    () => [
      { label: "Program", value: selected.label },
      { label: "Format", value: "Hybrid · Online or Offline" },
      {
        label: "Duration",
        value: selected.duration.replace(/^Duration:\s*/i, ""),
      },
      {
        label: selected.liveLabs.toLowerCase().includes("lab hours") ? "Lab Hours" : "Live Labs",
        value: selected.liveLabs.replace(/^(Live Labs|Lab Hours):\s*/i, ""),
      },
      {
        label: "Projects",
        value: selected.projectsCount.replace(/^Projects:\s*/i, ""),
      },
      {
        label: "Capstone",
        value: selected.capstone.replace(/^Capstone:\s*/i, ""),
      },
      {
        label: "Price",
        value: `${selected.salePrice} (MRP ${selected.listPrice})`,
      },
      {
        label: "Mentor",
        value: `${program.instructor.name} · ${program.instructor.company}`,
      },
      { label: "Certificate", value: "Program completion" },
    ],
    [selected, program.instructor.name, program.instructor.company],
  );

  const pickTrack = (id: string) => {
    setSelectedId(id);
    window.location.hash = `track-${id}`;
  };

  const visualSrc = selected.visualPhoto || program.heroPhoto;
  const waText = encodeURIComponent(
    `Hi Syncpedia, I want to enroll in the ${program.title} — ${selected.label} (hybrid online/offline). Please guide me.`,
  );

  return (
    <>
      <CourseViewContent
        slug={selected.paymentSlug || program.slug}
        title={`${program.title} · ${selected.label}`}
      />
      <nav className="major-subnav" aria-label="Program location">
        <div className="major-subnav-inner">
          <ol className="major-subnav-crumbs">
            <li>
              <Link href="/">Home</Link>
            </li>
            <li>
              <Link href="/courses">Courses</Link>
            </li>
            <li>
              <span aria-current="page">{program.shortTitle}</span>
            </li>
          </ol>
        </div>
      </nav>

      <section className="major-track-select" id="programs">
        <div className="major-track-select-inner">
          <p className="script-label">Special programs</p>
          <h2>Choose your path</h2>
          <p>Both are hybrid (online or offline). Pick one to see the curriculum below.</p>
          <div className="major-track-grid major-track-grid--compact">
            {program.curricula.map((c) => {
              const shortName = c.id === "cehp" ? "CEHP" : "Foundation Cybersecurity";
              const nudge =
                c.id === "cehp"
                  ? "Go deeper into ethical hacking labs."
                  : "Start strong with defence-first foundations.";
              return (
                <button
                  key={c.id}
                  type="button"
                  className={`major-track-card major-track-card--compact${c.id === selected.id ? " is-selected" : ""}`}
                  onClick={() => pickTrack(c.id)}
                >
                  <span className="major-track-card-top">
                    <span className="major-track-card-kicker">
                      {c.id === "cehp" ? "CEHP" : "Foundation"}
                    </span>
                    {c.id === selected.id ? (
                      <span className="major-track-card-badge">Selected</span>
                    ) : null}
                  </span>
                  <strong>{shortName}</strong>
                  <p className="major-track-card-nudge">{nudge}</p>
                  <span className="major-track-card-meta">
                    <span>12 weeks</span>
                    <span>Hybrid</span>
                    <span>{c.id === "cehp" ? "80+ labs" : "50+ labs"}</span>
                  </span>
                  <span className="major-track-card-foot">
                    <span className="major-track-card-price">
                      <span className="major-price-sale">{c.salePrice}</span>
                      <span className="major-price-list">{c.listPrice}</span>
                    </span>
                    <span className="major-track-card-cta">
                      {c.id === selected.id ? "Viewing ↓" : "View →"}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <section className="major-detail-hero major-detail-hero--compact">
        <div className="major-detail-hero-bg" aria-hidden="true" />
        <div className="major-detail-hero-inner">
          <div className="major-detail-hero-copy">
            <div className="detail-tags">
              <span className="detail-tag detail-tag-green">SPECIAL PROGRAMS</span>
              <span className="detail-tag detail-tag-blue">HYBRID</span>
              <span className="major-hurry-pill">{program.hurryLabel}</span>
            </div>
            <p className="script-label major-brand-label">
              <Image className="label-star-img" src="/assets/doodle-star.png" alt="" width={22} height={22} />
              Syncpedia special programs
            </p>
            <h1>{selected.label}</h1>
            <p className="lead">{selected.subtitle}</p>
            <div className="major-price-row">
              <span className="major-price-sale">{selected.salePrice}</span>
              <span className="major-price-list">{selected.listPrice}</span>
              <span className="major-price-save">Save ₹{saveInr.toLocaleString("en-IN")}</span>
            </div>
            <p className="detail-instructor">
              <MentorFace mentorId={program.instructor.id} size={48} variant="soft" alt="" />
              <span>
                Taught by <strong>{program.instructor.name}</strong> · {program.instructor.company}
              </span>
            </p>
            <MajorProgramFaceStack enrolledLabel={program.enrolled} />
            <div className="detail-hero-actions">
              <a className="button button-orange" href="#enroll">
                Enroll · {selected.salePrice}
              </a>
              <a className="button button-dark" href="#enroll">
                View curriculum
              </a>
            </div>
          </div>

          <div className="major-detail-hero-media">
            <div
              key={selected.id}
              className={`major-media-frame major-media-frame--infographic${isCehp ? " is-cehp" : ""}`}
            >
              <Image
                src={visualSrc}
                alt={selected.label}
                width={1024}
                height={1024}
                priority
              />
            </div>
          </div>
        </div>
      </section>

      <MajorProgramLearners />

      <section className="major-trust" aria-label="Program highlights">
        <div className="major-trust-inner">
          <article>
            <strong>From ₹35,999</strong>
            <p>Foundation Level Cybersecurity Program ₹35,999 · CEHP ₹38,999 — hurry prices.</p>
          </article>
          <article>
            <strong>Hybrid learning</strong>
            <p>Attend online or offline — your choice.</p>
          </article>
          <article>
            <strong>Ex-Amazon mentor</strong>
            <p>Learn with {program.instructor.name}.</p>
          </article>
          <article>
            <strong>{isCehp ? "80+ lab hours" : "50+ live labs"}</strong>
            <p>Practice safely in guided environments.</p>
          </article>
        </div>
      </section>

      <section className="section detail-layout" id="enroll">
        <div className="detail-content">
          <article className="detail-block">
            <p className="detail-kicker">Selected program</p>
            <h2>{selected.label}</h2>
            <p className="detail-overview">{selected.subtitle}</p>
            <div className="major-home-track-tabs" role="tablist" aria-label="Program tracks">
              {program.curricula.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  role="tab"
                  aria-selected={c.id === selected.id}
                  className={`major-home-track-tab${c.id === selected.id ? " is-active" : ""}`}
                  onClick={() => pickTrack(c.id)}
                >
                  {c.id === "cehp" ? "CEHP" : "Foundation Level Cybersecurity Program"}
                </button>
              ))}
            </div>
          </article>

          <article className="detail-block">
            <p className="detail-kicker">Syllabus</p>
            <h2>Curriculum overview</h2>
            <TrackCurriculum curriculum={selected} />
          </article>

          <article className="detail-block" id="learn">
            <p className="detail-kicker">Skills</p>
            <h2>What you&apos;ll learn · {isCehp ? "CEHP" : "Foundation"}</h2>
            <ul className="learn-grid">
              {(isCehp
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
                  ]
              ).map((l) => (
                <li key={l}>
                  <span aria-hidden="true">✓</span>
                  <p>{l}</p>
                </li>
              ))}
            </ul>
          </article>

          <article className="detail-block">
            <p className="detail-kicker">Audience</p>
            <h2>Who this program is for</h2>
            <div className="audience-grid">
              {program.audience.map((a) => (
                <div key={a.title} className="audience-card">
                  <strong>{a.title}</strong>
                  <p>{a.text}</p>
                </div>
              ))}
            </div>
          </article>

          <article className="detail-block detail-outcome-block">
            <div className="detail-outcome-card">
              <p className="detail-kicker">After the program</p>
              <h2>You&apos;ll walk away ready</h2>
              <ul className="outcome-points">
                {program.outcomes.map((o) => (
                  <li key={o}>{o}</li>
                ))}
              </ul>
            </div>
          </article>

          <article className="detail-block">
            <p className="detail-kicker">Faculty</p>
            <h2>Your program mentor</h2>
            <div className="mentor-row mentor-row-one">
              <figure className="mentor-card mentor-card-icon major-mentor-card">
                <MentorFace mentorId={program.instructor.id} size={96} variant="soft" alt="" />
                <figcaption>
                  <strong>{program.instructor.name}</strong>
                  <span>
                    {program.instructor.role} · {program.instructor.company}
                  </span>
                  <p>{program.instructor.bio}</p>
                </figcaption>
              </figure>
            </div>
          </article>
        </div>

        <aside className="detail-sidebar">
          <div className="detail-card major-enroll-card">
            <div className="detail-card-thumb">
              <Image
                key={selected.id}
                src={visualSrc}
                alt={selected.label}
                width={320}
                height={320}
              />
            </div>
            <div className="major-side-price">
              <span className="major-price-sale">{selected.salePrice}</span>
              <span className="major-price-list">{selected.listPrice}</span>
            </div>
            <p className="detail-price-note">
              {program.hurryLabel} · {selected.label} · Hybrid
            </p>
            <BuyCourseButton
              slug={selected.paymentSlug}
              title={`${program.title} · ${selected.label}`}
            />
            <CourseInterestForm
              page={`/courses/${program.slug}`}
              courseSlug={selected.paymentSlug}
              courseTitle={`${program.title} · ${selected.label}`}
              formPrefix="major-interest"
            />
            <a className="button button-dark detail-side-secondary" href={studentsUrl("/dashboard")}>
              Student dashboard
            </a>
            <DetailLeadCtas
              contactHref={`/contact?intent=student&course=${encodeURIComponent(selected.paymentSlug)}&from=${encodeURIComponent(`/courses/${program.slug}`)}`}
              whatsappHref={`https://wa.me/919032452123?text=${waText}`}
              page={`/courses/${program.slug}`}
              course={selected.paymentSlug}
              formPrefix="major-program"
            />
            <h3>This program includes</h3>
            <ul className="meta-list">
              {selectedIncludes.map((item) => (
                <li key={item.label}>
                  <span>▣</span>
                  <em>{item.label}</em>
                  <b>{item.value}</b>
                </li>
              ))}
            </ul>
            <div className="detail-guarantee">
              <strong>Learn with confidence</strong>
              <p>
                {selected.label} · Hybrid online or offline · {program.instructor.company} mentorship ·
                career support.
              </p>
            </div>
          </div>
        </aside>
      </section>

      {related.length ? (
        <section className="section related-courses">
          <div className="section-heading reveal visible">
            <p className="script-label">Related</p>
            <h2>Explore more courses</h2>
            <p>Other Syncpedia paths that pair well with this program.</p>
          </div>
          <div className="courses-grid related-grid">
            {related.map((c) => (
              <CourseCard key={c.slug} course={c} />
            ))}
          </div>
        </section>
      ) : null}

      <section className="final-cta section" id="cta">
        <p className="script-label">Get In Touch</p>
        <h2>Ready for {isCehp ? "CEHP" : "Foundation Level Cybersecurity Program"}?</h2>
        <p>
          Hybrid online or offline · enroll at {selected.salePrice} with {program.instructor.name}.
        </p>
        <a className="button button-orange" href="#enroll">
          Enroll · {selected.salePrice}
        </a>
      </section>
    </>
  );
}
