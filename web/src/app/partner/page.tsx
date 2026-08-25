import Image from "next/image";
import { PartnerScrollLink } from "@/components/partner/PartnerScrollLink";
import { PartnerHashCleaner } from "@/components/partner/PartnerHashCleaner";
import { PartnerScrollReveal } from "@/components/partner/PartnerScrollReveal";
import { PartnerRoadmap } from "@/components/partner/PartnerRoadmap";
import { PartnerMotionReel } from "@/components/partner/PartnerMotionReel";
import { SITE } from "@/lib/site";

const HERO_COLS = [
  {
    src: "/assets/partner/hero-col-1.png",
    alt: "Students in campus lab during Syncpedia visit",
    label: "Campus visit",
  },
  {
    src: "/assets/partner/office-collab-1.png",
    alt: "Students training together in a Syncpedia lab session",
    label: "3.5-month training",
  },
  {
    src: "/assets/partner/hero-col-3.png",
    alt: "Campus selection exam in progress",
    label: "Selection exam",
  },
];
const CAMPUS = "/assets/partner/campus-lab-1.png";

/** Gallery-only. never reused in hero / stack / other sections */
const GALLERY = [
  "/assets/partner/campus-talk.png",
  "/assets/partner/campus-meeting.png",
  "/assets/partner/extra-6.jpg",
  "/assets/partner/extra-1.jpg",
  "/assets/partner/extra-10.jpg",
  "/assets/partner/extra-3.jpg",
  "/assets/partner/extra-2.jpg",
  "/assets/partner/extra-7.jpg",
];

const WHY = [
  {
    title: "On-campus industry briefing",
    desc: "We visit your college and explain the full partnership to leadership and students.",
    icon: "building" as const,
    accent: false,
  },
  {
    title: "Merit-based scholarships",
    desc: "Top 3 scorers get fully funded seats; ranks 3–6 get 50% scholarship.",
    icon: "award" as const,
    accent: true,
  },
  {
    title: "3.5-month LLM + cybersecurity",
    desc: "Real-time scenarios, ethical hacking, secure coding, and AI security labs.",
    icon: "shield" as const,
    accent: false,
  },
  {
    title: "Teams of three",
    desc: "Students train like industry squads with collaboration and peer ownership.",
    icon: "users" as const,
    accent: false,
  },
  {
    title: "Confirm placement",
    desc: "After the final exam, top performers are considered for Syncpedia roles.",
    icon: "briefcase" as const,
    accent: true,
  },
];

const CAMPUS_COVER = [
  { title: "Program goals", hint: "Outcomes & expectations", icon: "building" as const, tone: "a" },
  { title: "Scholarships", hint: "Selection & funding rules", icon: "award" as const, tone: "b" },
  { title: "Training plan", hint: "3.5 months · LLM + cyber", icon: "shield" as const, tone: "c" },
  { title: "Teams of 3", hint: "Industry-style squads", icon: "users" as const, tone: "d" },
  { title: "Confirm placement", hint: "Top 6 Syncpedia pathway", icon: "briefcase" as const, tone: "e" },
];

/** Tabler-style stroke icons (inline. no extra package) */
function WhyIcon({ name }: { name: (typeof WHY)[number]["icon"] }) {
  const common = {
    width: 22,
    height: 22,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.75,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true as const,
  };
  switch (name) {
    case "building":
      return (
        <svg {...common}>
          <path d="M3 21h18" />
          <path d="M5 21v-14l7 -4l7 4v14" />
          <path d="M9 9v.01" />
          <path d="M9 12v.01" />
          <path d="M9 15v.01" />
          <path d="M9 18v.01" />
          <path d="M15 9v.01" />
          <path d="M15 12v.01" />
          <path d="M15 15v.01" />
          <path d="M15 18v.01" />
        </svg>
      );
    case "award":
      return (
        <svg {...common}>
          <path d="M12 9a3 3 0 1 0 0 -6a3 3 0 0 0 0 6z" />
          <path d="M12 15l-2 6l2 -1.5l2 1.5z" />
          <path d="M6.5 9.5a7 7 0 0 0 11 0" />
        </svg>
      );
    case "shield":
      return (
        <svg {...common}>
          <path d="M12 3a12 12 0 0 0 8.5 3a12 12 0 0 1 -8.5 15a12 12 0 0 1 -8.5 -15a12 12 0 0 0 8.5 -3" />
          <path d="M12 11m-1 0a1 1 0 1 0 2 0a1 1 0 1 0 -2 0" />
          <path d="M12 12v2.5" />
        </svg>
      );
    case "users":
      return (
        <svg {...common}>
          <path d="M9 7m-4 0a4 4 0 1 0 8 0a4 4 0 1 0 -8 0" />
          <path d="M3 21v-2a4 4 0 0 1 4 -4h4a4 4 0 0 1 4 4v2" />
          <path d="M16 3.13a4 4 0 0 1 0 7.75" />
          <path d="M21 21v-2a4 4 0 0 0 -3 -3.85" />
        </svg>
      );
    case "briefcase":
      return (
        <svg {...common}>
          <path d="M3 7a2 2 0 0 1 2 -2h14a2 2 0 0 1 2 2v11a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2z" />
          <path d="M8 7v-2a2 2 0 0 1 2 -2h4a2 2 0 0 1 2 2v2" />
          <path d="M12 12v.01" />
          <path d="M3 13a20 20 0 0 0 18 0" />
        </svg>
      );
  }
}

const BENEFIT_CHIPS = [
  { title: "Learn", desc: "LLM + cyber skills", tone: "blue" },
  { title: "Build", desc: "Real-time labs", tone: "violet" },
  { title: "Secure", desc: "Ethical hacking", tone: "amber" },
  { title: "Team", desc: "3 per squad", tone: "green" },
  { title: "Place", desc: "Top 6 pathway", tone: "rose" },
];

const TRACKS = [
  { title: "LLM workflows", desc: "Build faster with AI copilots and secure delivery habits.", tone: "blue" },
  { title: "Ethical hacking", desc: "Offense informs defense across web, API, and cloud.", tone: "violet" },
  { title: "Secure engineering", desc: "Ship software that stands up to real threats.", tone: "green" },
  { title: "Cloud & API security", desc: "Protect modern stacks used in industry projects.", tone: "amber" },
  { title: "AI security labs", desc: "Defend LLM-powered systems and data pipelines.", tone: "rose" },
  { title: "Interview readiness", desc: "Portfolio, drills, and placement preparation.", tone: "teal" },
];

const OUTCOMES = [
  {
    title: "Research portfolio",
    items: ["Applied scenario work", "Team project evidence", "Mentor-reviewed labs"],
    tone: "a",
    step: "01",
    icon: "portfolio" as const,
    blurb: "Proof of what you built, ready for mentors, recruiters, and interviews.",
  },
  {
    title: "Industry certificate",
    items: ["Program completion", "Skills validation", "College + Syncpedia recognition"],
    tone: "b",
    step: "02",
    icon: "certificate" as const,
    blurb: "A credential that signals real LLM + cybersecurity capability.",
  },
  {
    title: "Placement pathway",
    items: ["Final assessment", "Top 6 priority track", "Syncpedia consideration"],
    tone: "c",
    step: "03",
    icon: "placement" as const,
    blurb: "Top performers get priority consideration for Syncpedia roles.",
  },
];

function OutcomeIcon({ name }: { name: (typeof OUTCOMES)[number]["icon"] }) {
  const common = {
    width: 20,
    height: 20,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.75,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true as const,
  };
  switch (name) {
    case "portfolio":
      return (
        <svg {...common}>
          <path d="M3 7a2 2 0 0 1 2 -2h14a2 2 0 0 1 2 2v10a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2z" />
          <path d="M7 7v-2a2 2 0 0 1 2 -2h6a2 2 0 0 1 2 2v2" />
          <path d="M8 12h8" />
          <path d="M8 16h5" />
        </svg>
      );
    case "certificate":
      return (
        <svg {...common}>
          <path d="M15 15m-3 0a3 3 0 1 0 6 0a3 3 0 1 0 -6 0" />
          <path d="M13 17.5v4.5l2 -1.5l2 1.5v-4.5" />
          <path d="M10 19h-5a2 2 0 0 1 -2 -2v-10c0 -1.1 .9 -2 2 -2h14a2 2 0 0 1 2 2v10a2 2 0 0 1 -1 1.73" />
          <path d="M6 9h12" />
          <path d="M6 12h3" />
        </svg>
      );
    case "placement":
      return (
        <svg {...common}>
          <path d="M3 7a2 2 0 0 1 2 -2h14a2 2 0 0 1 2 2v11a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2z" />
          <path d="M8 7v-2a2 2 0 0 1 2 -2h4a2 2 0 0 1 2 2v2" />
          <path d="M12 12v.01" />
          <path d="M3 13a20 20 0 0 0 18 0" />
        </svg>
      );
  }
}

const FAQS = [
  {
    q: "How does Syncpedia run this at our college?",
    a: "We visit campus to brief leadership and students, conduct the selection exam, then train the selected cohort over 3.5 months with mentors, labs, and real-time scenarios.",
  },
  {
    q: "How do scholarship seats work?",
    a: "After the campus selection exam, the top 3 scorers receive fully funded scholarship seats. Ranks 3–6 receive a 50% scholarship, subject to available seats and assessment rules.",
  },
  {
    q: "What do students learn in 3.5 months?",
    a: "LLM-assisted development with cybersecurity: ethical hacking, secure coding, web/API/cloud security, AI security, and applied labs built around real-time scenarios.",
  },
  {
    q: "How do teams work during training?",
    a: "Students work in teams of three for labs, research tasks, and peer review, mirroring how professional engineering teams collaborate.",
  },
  {
    q: "What happens after the program?",
    a: "A final assessment is conducted. Top performers, typically up to six, receive priority consideration for placement at Syncpedia Technologies.",
  },
];

export default function PartnerPage() {
  return (
    <>
      <PartnerHashCleaner />
      <PartnerScrollReveal />
      <header className="p-nav">
        <div className="p-wrap p-nav-inner">
          <a className="p-brand" href={SITE.url}>
            <Image src="/assets/brand/lockup-orange-dark.png" alt="Syncpedia" width={158} height={42} priority />
          </a>
          <nav className="p-nav-links" aria-label="Page">
            <PartnerScrollLink href="#why">Why join</PartnerScrollLink>
            <PartnerScrollLink href="#roadmap">Roadmap</PartnerScrollLink>
            <PartnerScrollLink href="#program">Program</PartnerScrollLink>
            <PartnerScrollLink href="#faq">FAQ</PartnerScrollLink>
          </nav>
          <a className="p-btn p-btn--green p-btn--sm" href="/apply">
            Apply For Program
          </a>
        </div>
      </header>

      <main>
        {/* HERO */}
        <section className="p-hero">
          <div className="p-wrap p-hero-stack">
            <div className="p-hero-copy">
              <p className="p-badge">AI Cybersecurity Research Partnership</p>
              <h1 className="p-h1">
                Shape the <span className="p-em">future</span> of campus talent with Syncpedia
              </h1>
              <p className="p-lead">
                We visit your engineering college, select students through a merit exam, train them
                for 3.5 months in LLM + cybersecurity, and open a Syncpedia placement pathway for
                top performers.
              </p>
            </div>
            <aside className="p-hero-aside" aria-label="Partnership snapshot">
              <p className="p-hero-aside-label">At a glance</p>
              <ul className="p-hero-aside-list">
                <li>
                  <strong>Campus visit</strong>
                  <span>Briefing for principals &amp; TPOs</span>
                </li>
                <li>
                  <strong>Merit exam</strong>
                  <span>Ranks 1–3 fully funded · 3–6 at 50%</span>
                </li>
                <li>
                  <strong>3.5-month training</strong>
                  <span>LLM + cybersecurity · teams of 3</span>
                </li>
                <li>
                  <strong>Top 6 pathway</strong>
                  <span>Priority Syncpedia placement track</span>
                </li>
              </ul>
            </aside>
            <div className="p-hero-cols" aria-label="Partnership moments">
              {HERO_COLS.map((item, i) => (
                <figure
                  key={item.src}
                  className="p-hero-col"
                  style={{ ["--i" as string]: String(i) }}
                >
                  <img
                    src={item.src}
                    alt={item.alt}
                    loading={i === 0 ? "eager" : "lazy"}
                  />
                  <figcaption className="p-hero-col-label">{item.label}</figcaption>
                </figure>
              ))}
            </div>
            <div className="p-stats">
              <div className="p-stat">
                <strong>3.5</strong>
                <span>Month program</span>
              </div>
              <div className="p-stat">
                <strong>Top 3</strong>
                <span>Fully funded seats</span>
              </div>
              <div className="p-stat">
                <strong>3–6</strong>
                <span>50% scholarship</span>
              </div>
              <div className="p-stat">
                <strong>Top 6</strong>
                <span>Confirm placement</span>
              </div>
            </div>
          </div>
        </section>

        {/* WHY */}
        <section className="p-section" id="why">
          <div className="p-wrap">
            <div className="p-why-panel">
              <div className="p-why-head">
                <p className="p-kicker">Why colleges partner with us</p>
                <h2 className="p-h2">
                  A clear path from campus visit to <span className="p-em">industry readiness</span>
                </h2>
              </div>
              <div className="p-why-grid">
                <ol className="p-why-timeline p-reveal-group">
                  {WHY.map((item, i) => (
                    <li
                      key={item.title}
                      className={`p-why-step p-reveal${item.accent ? " p-why-step--accent" : ""}`}
                      style={{ ["--i" as string]: String(i) }}
                    >
                      <span className="p-why-icon" aria-hidden="true">
                        <WhyIcon name={item.icon} />
                      </span>
                      <div className="p-why-step-copy">
                        <strong>{item.title}</strong>
                        <p>{item.desc}</p>
                      </div>
                    </li>
                  ))}
                </ol>
                <aside className="p-side-card">
                  <div className="p-side-card-media">
                    <img src={CAMPUS} alt="Syncpedia campus presentation" />
                    <span className="p-side-card-chip">Campus briefing</span>
                  </div>
                  <div className="p-side-card-body">
                    <p className="p-side-card-kicker">On every visit</p>
                    <h3>What we cover on campus</h3>
                    <div className="p-cover-grid">
                      {CAMPUS_COVER.map((item) => (
                        <article key={item.title} className={`p-cover-tile p-cover-tile--${item.tone}`}>
                          <span className="p-cover-icon" aria-hidden="true">
                            <WhyIcon name={item.icon} />
                          </span>
                          <div className="p-cover-copy">
                            <strong>{item.title}</strong>
                            <span>{item.hint}</span>
                          </div>
                        </article>
                      ))}
                    </div>
                  </div>
                </aside>
              </div>
            </div>
          </div>
        </section>

        {/* BENEFIT CHIPS */}
        <section className="p-section p-section--soft">
          <div className="p-wrap">
            <div className="p-center">
              <p className="p-kicker">Benefits of joining</p>
              <h2 className="p-h2">
                Learn. Build. Secure. <span className="p-em">Get placed.</span>
              </h2>
            </div>
            <div className="p-chip-row p-reveal-group">
              {BENEFIT_CHIPS.map((c, i) => (
                <article
                  className={`p-chip-card p-chip-card--${c.tone} p-reveal`}
                  key={c.title}
                  style={{ ["--i" as string]: String(i) }}
                >
                  <strong>{c.title}</strong>
                  <span>{c.desc}</span>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* ROADMAP */}
        <section className="p-section" id="roadmap">
          <div className="p-wrap">
            <div className="p-center">
              <p className="p-kicker">Partnership journey</p>
              <h2 className="p-h2">
                From campus visit to <span className="p-em">Syncpedia placement</span>
              </h2>
            </div>
            <PartnerRoadmap />
            <div className="p-mini-stats p-reveal-group">
              <div className="p-mini-stat p-reveal" style={{ ["--i" as string]: "0" }}>
                <strong>3.5 months</strong>
                <span>Training duration</span>
              </div>
              <div className="p-mini-stat p-reveal" style={{ ["--i" as string]: "1" }}>
                <strong>3 / team</strong>
                <span>Squad size</span>
              </div>
              <div className="p-mini-stat p-reveal" style={{ ["--i" as string]: "2" }}>
                <strong>Mentor-led</strong>
                <span>Industry guidance</span>
              </div>
            </div>
          </div>
        </section>

        {/* SCHOLARSHIPS. primary highlight */}
        <section className="p-section p-scholarships" aria-labelledby="p-scholar-title">
          <div className="p-wrap">
            <div className="p-scholar-stage">
              <div className="p-scholar-glow" aria-hidden="true" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className="p-scholar-doodle p-scholar-doodle--star" src="/assets/doodle-star.svg" alt="" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className="p-scholar-doodle p-scholar-doodle--spark" src="/assets/doodle-spark.svg" alt="" />

              <div className="p-center p-scholar-head">
                <p className="p-kicker">Merit scholarships</p>
                <h2 className="p-h2" id="p-scholar-title">
                  Earn your seat in the <span className="p-em">internship program</span>
                </h2>
                <p className="p-scholar-sub">
                  Top scorers unlock funded seats in the 3.5-month Syncpedia pathway.
                </p>
              </div>

              <div className="p-scholar-showcase p-reveal-group">
                <article className="p-scholar p-scholar--full p-reveal" style={{ ["--i" as string]: "0" }}>
                  <div className="p-scholar-ticket" aria-hidden="true">
                    Seat
                  </div>
                  <div className="p-scholar-ring" aria-hidden="true">
                    <span className="p-scholar-ring-core">1–3</span>
                  </div>
                  <div className="p-scholar-body">
                    <p className="p-scholar-rank">Ranks 1 – 3</p>
                    <h3>Fully funded seats</h3>
                    <p className="p-scholar-big" aria-label="100 percent">
                      <span className="p-scholar-num">100</span>
                      <span className="p-scholar-pct">%</span>
                    </p>
                    <p className="p-scholar-desc">Full scholarship, no program fee for top scorers.</p>
                  </div>
                </article>

                <article className="p-scholar p-scholar--half p-reveal" style={{ ["--i" as string]: "1" }}>
                  <div className="p-scholar-ticket p-scholar-ticket--alt" aria-hidden="true">
                    Merit
                  </div>
                  <div className="p-scholar-ring p-scholar-ring--alt" aria-hidden="true">
                    <span className="p-scholar-ring-core">3–6</span>
                  </div>
                  <div className="p-scholar-body">
                    <p className="p-scholar-rank">Ranks 3 – 6</p>
                    <h3>Merit scholarship</h3>
                    <p className="p-scholar-big" aria-label="50 percent">
                      <span className="p-scholar-num">50</span>
                      <span className="p-scholar-pct">%</span>
                    </p>
                    <p className="p-scholar-desc">Half the program fee waived for next top performers.</p>
                  </div>
                </article>

                <article className="p-scholar p-scholar--path p-reveal" style={{ ["--i" as string]: "2" }}>
                  <div className="p-scholar-ticket p-scholar-ticket--path" aria-hidden="true">
                    Path
                  </div>
                  <div className="p-scholar-ring p-scholar-ring--path" aria-hidden="true">
                    <span className="p-scholar-ring-core">3.5</span>
                  </div>
                  <div className="p-scholar-body">
                    <p className="p-scholar-rank">Internship track</p>
                    <h3>Hybrid training</h3>
                    <p className="p-scholar-big" aria-label="3.5 months">
                      <span className="p-scholar-num p-scholar-num--sm">3.5</span>
                      <span className="p-scholar-pct">mo</span>
                    </p>
                    <p className="p-scholar-desc">
                      LLM + cyber labs with mentors. The Syncpedia pathway winners join.
                    </p>
                  </div>
                </article>
              </div>
            </div>
          </div>
        </section>

        {/* PROGRAM TRACKS */}
        <section className="p-section" id="program">
          <div className="p-wrap">
            <div className="p-center">
              <p className="p-kicker">3.5-month program</p>
              <h2 className="p-h2">
                LLM training + cybersecurity. <span className="p-em">Real-time scenarios.</span>
              </h2>
            </div>
            <div className="p-track-grid p-reveal-group">
              {TRACKS.map((t, i) => (
                <article
                  className={`p-track p-track--${t.tone} p-reveal`}
                  key={t.title}
                  style={{ ["--i" as string]: String(i) }}
                >
                  <h3>{t.title}</h3>
                  <p>{t.desc}</p>
                </article>
              ))}
            </div>
            <div className="p-oval-wrap">
              <PartnerMotionReel />
            </div>
          </div>
        </section>

        {/* OUTCOMES */}
        <section className="p-section p-section--soft" id="outcomes">
          <div className="p-wrap">
            <div className="p-center p-outcomes-head">
              <p className="p-kicker">After the program</p>
              <h2 className="p-h2">
                Clear outcomes for <span className="p-em">every student</span>
              </h2>
              <p className="p-outcomes-lead">
                Finish with a portfolio, a recognized certificate, and a real shot at Syncpedia
                placement, not just a completion badge.
              </p>
            </div>
            <div className="p-outcome-grid p-reveal-group">
              {OUTCOMES.map((o, i) => (
                <article
                  className={`p-outcome p-outcome--${o.tone} p-reveal`}
                  key={o.title}
                  style={{ ["--i" as string]: String(i) }}
                >
                  <div className="p-outcome-top">
                    <span className="p-outcome-step">{o.step}</span>
                    <span className="p-outcome-badge" aria-hidden="true">
                      <OutcomeIcon name={o.icon} />
                    </span>
                  </div>
                  <h3>{o.title}</h3>
                  <p className="p-outcome-blurb">{o.blurb}</p>
                  <ul>
                    {o.items.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* GALLERY */}
        <section className="p-section" id="gallery">
          <div className="p-wrap">
            <div className="p-center">
              <p className="p-kicker">Gallery</p>
              <h2 className="p-h2">
                Campus visits, labs, mentoring, <span className="p-em">assessments</span>
              </h2>
            </div>
            <div className="p-gallery p-reveal-group">
              {GALLERY.map((src, i) => (
                <figure
                  className="p-gallery-card p-reveal"
                  key={src}
                  style={{ ["--i" as string]: String(i) }}
                >
                  <img src={src} alt="" loading={i < 2 ? "eager" : "lazy"} />
                </figure>
              ))}
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section className="p-section p-section--soft" id="faq">
          <div className="p-wrap p-faq-grid">
            <div>
              <p className="p-kicker">FAQ</p>
              <h2 className="p-h2">
                Answers for <span className="p-em">principals & TPOs</span>
              </h2>
              <div className="p-guidelines">
                <h3>Partnership guidelines</h3>
                <ul>
                  <li>Campus visit + leadership briefing</li>
                  <li>Merit exam for scholarship seats</li>
                  <li>3.5-month mentor-led training</li>
                  <li>Teams of 3 throughout the program</li>
                  <li>Final exam → Syncpedia pathway</li>
                </ul>
              </div>
            </div>
            <div className="p-faq">
              {FAQS.map((f) => (
                <details className="p-faq-item" key={f.q}>
                  <summary>{f.q}</summary>
                  <p>{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* FINAL CTA */}
        <section className="p-banner p-banner--final" id="partner">
          <div className="p-banner-bg" aria-hidden="true">
            <img src="/assets/partner/cta-bg.jpg" alt="" />
          </div>
          <div className="p-wrap p-banner-inner">
            <Image
              src="/assets/brand/lockup-orange-white.png"
              alt="Syncpedia"
              width={180}
              height={52}
              className="p-banner-logo"
            />
            <h2>Ready to bring Syncpedia to your campus?</h2>
            <p>We&apos;ll present scholarships, roadmap, training, and the placement pathway.</p>
            <div className="p-btn-row p-btn-row--center">
              <a className="p-btn p-btn--white" href="/apply">
                Apply For Program
              </a>
              <a
                className="p-btn p-btn--ghost-white"
                href="mailto:partnerships@syncpedia.in?subject=Partnership%20Proposal%20Request"
              >
                Request proposal
              </a>
            </div>
          </div>
        </section>
      </main>

      <footer className="p-footer">
        <div className="p-wrap p-footer-grid">
          <div>
            <Image src="/assets/brand/lockup-orange-dark.png" alt="Syncpedia" width={158} height={42} />
            <p>
              Syncpedia Technologies Pvt. Ltd.
              <br />
              AI · Cybersecurity · Secure Software Engineering
            </p>
          </div>
          <div>
            <strong>Contact</strong>
            <ul>
              <li>
                <a href="mailto:partnerships@syncpedia.in">partnerships@syncpedia.in</a>
              </li>
              <li>
                <a href="mailto:support@syncpedia.in">support@syncpedia.in</a>
              </li>
              <li>Hyderabad, India</li>
            </ul>
          </div>
          <div>
            <strong>Links</strong>
            <ul>
              <li>
                <a href="https://www.syncpedia.in">www.syncpedia.in</a>
              </li>
              <li>
                <a href="https://app.syncpedia.in">app.syncpedia.in</a>
              </li>
            </ul>
          </div>
        </div>
      </footer>
    </>
  );
}
