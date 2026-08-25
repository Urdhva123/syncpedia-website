import Image from "next/image";
import Link from "next/link";
import { PartnerMotionReel } from "@/components/partner/PartnerMotionReel";

type IconProps = { size?: number };

const iconStroke = {
  fill: "none" as const,
  stroke: "currentColor",
  strokeWidth: 1.75,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true as const,
};

/** Tabler-style stroke icons - one set for the whole page */
function IconShield({ size = 18 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" {...iconStroke}>
      <path d="M12 3a12 12 0 0 0 8.5 3a12 12 0 0 1 -8.5 15a12 12 0 0 1 -8.5 -15a12 12 0 0 0 8.5 -3" />
      <path d="M11 11l2 2l4 -4" />
    </svg>
  );
}

function IconBrain({ size = 18 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" {...iconStroke}>
      <path d="M15.5 13a3.5 3.5 0 0 0 -3.5 3.5v1a3.5 3.5 0 0 0 7 0v-1.8" />
      <path d="M8.5 13a3.5 3.5 0 0 1 3.5 3.5v1a3.5 3.5 0 0 1 -7 0v-1.8" />
      <path d="M17.5 16a3.5 3.5 0 0 0 0 -7h-.5" />
      <path d="M19 9.3v-.8a3.5 3.5 0 0 0 -7 0" />
      <path d="M6.5 16a3.5 3.5 0 0 1 0 -7h.5" />
      <path d="M5 9.3v-.8a3.5 3.5 0 0 1 7 0v.8" />
      <path d="M12 12v7" />
    </svg>
  );
}

function IconLock({ size = 18 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" {...iconStroke}>
      <path d="M5 13a2 2 0 0 1 2 -2h10a2 2 0 0 1 2 2v6a2 2 0 0 1 -2 2h-10a2 2 0 0 1 -2 -2z" />
      <path d="M8 11v-4a4 4 0 1 1 8 0v4" />
      <path d="M12 16v.01" />
    </svg>
  );
}

function IconBug({ size = 18 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" {...iconStroke}>
      <path d="M9 9v-3a3 3 0 0 1 6 0v3" />
      <path d="M8 9h8a6 6 0 0 1 1 3v3a5 5 0 0 1 -10 0v-3a6 6 0 0 1 1 -3" />
      <path d="M3 13h4" />
      <path d="M17 13h4" />
      <path d="M12 20v-6" />
      <path d="M4 19l3.35 -2" />
      <path d="M20 19l-3.35 -2" />
      <path d="M4 7l3.75 2.4" />
      <path d="M20 7l-3.75 2.4" />
    </svg>
  );
}

function IconRobot({ size = 18 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" {...iconStroke}>
      <path d="M6 8a2 2 0 0 1 2 -2h8a2 2 0 0 1 2 2v10a2 2 0 0 1 -2 2h-8a2 2 0 0 1 -2 -2z" />
      <path d="M12 4v2" />
      <path d="M9 12v.01" />
      <path d="M15 12v.01" />
      <path d="M9 16h6" />
      <path d="M5 11h-1" />
      <path d="M20 11h1" />
    </svg>
  );
}

function IconFlask({ size = 18 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" {...iconStroke}>
      <path d="M9 3h6" />
      <path d="M10 9v-6" />
      <path d="M14 9v-6" />
      <path d="M5 21h14" />
      <path d="M6 21l2 -8h8l2 8" />
      <path d="M8.5 13h7" />
    </svg>
  );
}

function IconCode({ size = 18 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" {...iconStroke}>
      <path d="M7 8l-4 4l4 4" />
      <path d="M17 8l4 4l-4 4" />
      <path d="M14 4l-4 16" />
    </svg>
  );
}

function IconAlert({ size = 18 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" {...iconStroke}>
      <path d="M12 9v4" />
      <path d="M12 16v.01" />
      <path d="M10.363 3.591l-8.106 13.534a1.914 1.914 0 0 0 1.636 2.871h16.214a1.914 1.914 0 0 0 1.636 -2.87l-8.106 -13.536a1.914 1.914 0 0 0 -3.274 0z" />
    </svg>
  );
}

function IconTarget({ size = 18 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" {...iconStroke}>
      <path d="M12 12m-1 0a1 1 0 1 0 2 0a1 1 0 1 0 -2 0" />
      <path d="M12 12m-5 0a5 5 0 1 0 10 0a5 5 0 1 0 -10 0" />
      <path d="M12 12m-9 0a9 9 0 1 0 18 0a9 9 0 1 0 -18 0" />
    </svg>
  );
}

function IconTrend({ size = 18 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" {...iconStroke}>
      <path d="M3 17l6 -6l4 4l8 -8" />
      <path d="M14 7h7v7" />
    </svg>
  );
}

function IconArrowRight({ size = 18 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" {...iconStroke}>
      <path d="M5 12h14" />
      <path d="M13 18l6 -6" />
      <path d="M13 6l6 6" />
    </svg>
  );
}

function IconBuilding({ size = 18 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" {...iconStroke}>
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
}

function IconFile({ size = 18 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" {...iconStroke}>
      <path d="M14 3v4a1 1 0 0 0 1 1h4" />
      <path d="M17 21h-10a2 2 0 0 1 -2 -2v-14a2 2 0 0 1 2 -2h7l5 5v11a2 2 0 0 1 -2 2z" />
      <path d="M9 9h1" />
      <path d="M9 13h6" />
      <path d="M9 17h6" />
    </svg>
  );
}

function IconPencil({ size = 18 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" {...iconStroke}>
      <path d="M4 20h4l10.5 -10.5a2.828 2.828 0 1 0 -4 -4l-10.5 10.5v4" />
      <path d="M13.5 6.5l4 4" />
    </svg>
  );
}

function IconLaptop({ size = 18 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" {...iconStroke}>
      <path d="M3 19h18" />
      <path d="M5 7a2 2 0 0 1 2 -2h10a2 2 0 0 1 2 2v8h-14z" />
    </svg>
  );
}

/** Hand-drawn squiggle underline for sketchy roadmap labels */
function SketchSquiggle() {
  return (
    <svg className="pcy-zigzag-squiggle" viewBox="0 0 80 10" aria-hidden="true">
      <path
        d="M2 6 C12 2, 18 9, 28 5 S42 2, 52 6 S68 9, 78 4"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

/**
 * Syncpedia-style margin sketches - doodles + irregular collage blobs.
 * Fills empty section air without adding more card grids.
 */
function SketchDecor({
  variant = "default",
}: {
  variant?: "default" | "mint" | "side" | "climb" | "close";
}) {
  return (
    <div className={`pcy-sketch-decor pcy-sketch-decor--${variant}`} aria-hidden="true">
      <span className="pcy-sketch-blob pcy-sketch-blob--a" />
      <span className="pcy-sketch-blob pcy-sketch-blob--b" />
      <span className="pcy-sketch-blob pcy-sketch-blob--c" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="pcy-doodle pcy-doodle--star" src="/assets/doodle-star.svg" alt="" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="pcy-doodle pcy-doodle--spark" src="/assets/doodle-spark.svg" alt="" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="pcy-doodle pcy-doodle--arrow" src="/assets/doodle-arrow.svg" alt="" />
      <svg className="pcy-sketch-loop" viewBox="0 0 120 80">
        <path
          d="M10 50 C28 18, 55 12, 72 34 S108 70, 112 42"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeDasharray="4 6"
        />
        <circle cx="18" cy="52" r="3" fill="currentColor" />
        <circle cx="98" cy="48" r="2.5" fill="currentColor" />
      </svg>
      {variant === "side" || variant === "mint" ? (
        <div className="pcy-sketch-collage">
          <span className="pcy-collage-tile pcy-collage-tile--1" />
          <span className="pcy-collage-tile pcy-collage-tile--2" />
          <span className="pcy-collage-tile pcy-collage-tile--3" />
          <span className="pcy-collage-sticker">✦</span>
        </div>
      ) : null}
      {variant === "climb" ? (
        <svg className="pcy-sketch-climb" viewBox="0 0 180 140">
          <path
            d="M12 120 L48 96 L84 108 L120 62 L156 78 L168 28"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray="5 7"
          />
          <path d="M158 36 l10 -14 l-16 4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="48" cy="96" r="4" fill="currentColor" />
          <circle cx="120" cy="62" r="4" fill="currentColor" />
        </svg>
      ) : null}
      {variant === "close" ? (
        <svg className="pcy-sketch-burst" viewBox="0 0 100 100">
          <path d="M50 8v14M50 78v14M8 50h14M78 50h14M22 22l10 10M68 68l10 10M78 22l-10 10M32 68l-10 10" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      ) : null}
    </div>
  );
}

function IconClipboard({ size = 18 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" {...iconStroke}>
      <path d="M9 5h-2a2 2 0 0 0 -2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2 -2v-12a2 2 0 0 0 -2 -2h-2" />
      <path d="M9 3m0 2a2 2 0 0 1 2 -2h2a2 2 0 0 1 2 2v0a2 2 0 0 1 -2 2h-2a2 2 0 0 1 -2 -2z" />
      <path d="M9 12h6" />
      <path d="M9 16h4" />
    </svg>
  );
}

function IconAward({ size = 18 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" {...iconStroke}>
      <path d="M12 9a3 3 0 1 0 0 -6a3 3 0 0 0 0 6z" />
      <path d="M12 15l-2 6l2 -1.5l2 1.5z" />
      <path d="M6.5 9.5a7 7 0 0 0 11 0" />
    </svg>
  );
}

function IconBook({ size = 18 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" {...iconStroke}>
      <path d="M3 19a9 9 0 0 1 9 0a9 9 0 0 1 9 0" />
      <path d="M3 6a9 9 0 0 1 9 0a9 9 0 0 1 9 0" />
      <path d="M3 6v13" />
      <path d="M12 6v13" />
      <path d="M21 6v13" />
    </svg>
  );
}

function IconBriefcase({ size = 18 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" {...iconStroke}>
      <path d="M3 7a2 2 0 0 1 2 -2h14a2 2 0 0 1 2 2v11a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2z" />
      <path d="M8 7v-2a2 2 0 0 1 2 -2h4a2 2 0 0 1 2 2v2" />
      <path d="M12 12v.01" />
      <path d="M3 13a20 20 0 0 0 18 0" />
    </svg>
  );
}

function IconCheck({ size = 18 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" {...iconStroke}>
      <path d="M5 12l5 5l10 -10" />
    </svg>
  );
}

function IconUsers({ size = 18 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" {...iconStroke}>
      <path d="M9 7m-4 0a4 4 0 1 0 8 0a4 4 0 1 0 -8 0" />
      <path d="M3 21v-2a4 4 0 0 1 4 -4h4a4 4 0 0 1 4 4v2" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
      <path d="M21 21v-2a4 4 0 0 0 -3 -3.85" />
    </svg>
  );
}

function IconClock({ size = 18 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" {...iconStroke}>
      <path d="M3 12a9 9 0 1 0 18 0a9 9 0 0 0 -18 0" />
      <path d="M12 7v5l3 3" />
    </svg>
  );
}

function IconMail({ size = 18 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" {...iconStroke}>
      <path d="M3 7a2 2 0 0 1 2 -2h14a2 2 0 0 1 2 2v10a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2z" />
      <path d="M3 7l9 6l9 -6" />
    </svg>
  );
}

function IconPhone({ size = 18 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" {...iconStroke}>
      <path d="M5 4h4l2 5l-2.5 1.5a11 11 0 0 0 5 5l1.5 -2.5l5 2v4a2 2 0 0 1 -2 2a16 16 0 0 1 -15 -15a2 2 0 0 1 2 -2" />
    </svg>
  );
}

const CAPABILITIES = [
  {
    label: "AI",
    src: "/assets/partner/cap/ai.jpg",
    alt: "Artificial intelligence neural network visualization",
  },
  {
    label: "Cybersecurity",
    src: "/assets/partner/cap/cybersecurity.jpg",
    alt: "Cybersecurity network and digital protection",
  },
  {
    label: "Ethical Hacking",
    src: "/assets/partner/cap/ethical-hacking.jpg",
    alt: "Ethical hacking and secure systems work",
  },
  {
    label: "AI Automation",
    src: "/assets/partner/cap/ai-automation.jpg",
    alt: "AI automation and robotics",
  },
  {
    label: "R&D",
    src: "/assets/partner/cap/rd.jpg",
    alt: "Research and development laboratory",
  },
] as const;

const RISK_CHAIN = [
  {
    n: "01",
    title: "AI ships products faster",
    hint: "Digital products go live with less review",
    Icon: IconCode,
    payoff: false,
  },
  {
    n: "02",
    title: "Security gaps appear",
    hint: "Hidden bugs slip into production",
    Icon: IconAlert,
    payoff: false,
  },
  {
    n: "03",
    title: "Attackers exploit them",
    hint: "Systems become easy targets",
    Icon: IconTarget,
    payoff: false,
  },
  {
    n: "04",
    title: "Security talent is needed",
    hint: "Demand rises. Trained graduates win",
    Icon: IconTrend,
    payoff: true,
  },
] as const;

const INTERN_STAGES = [
  { title: "Entry Assessment", Icon: IconClipboard },
  { title: "Merit Selection", Icon: IconAward },
  { title: "Hybrid Learning", Icon: IconBook },
  { title: "Industry Projects", Icon: IconBriefcase },
  { title: "Evaluation", Icon: IconCheck },
] as const;

const INTERN_HIGHLIGHTS = [
  { label: "3.5 months · 14 weeks", Icon: IconClock },
  { label: "Hybrid mentor-led labs", Icon: IconBook },
  { label: "Teams of three squads", Icon: IconUsers },
  { label: "Live security scenarios", Icon: IconBug },
] as const;

/** Package → role ladders for both course tracks */
const CYBERSECURITY_ROLES = [
  { package: "₹4–7 LPA", role: "SOC Analyst", level: "Entry" },
  { package: "₹4–8 LPA", role: "Junior Security Analyst", level: "Junior" },
  { package: "₹8–15 LPA", role: "AI Security Engineer", level: "Specialist" },
  { package: "₹10–20 LPA", role: "Security Engineer", level: "Mid" },
  { package: "₹22–40 LPA", role: "Security Lead", level: "Senior" },
] as const;

const ETHICAL_HACKING_ROLES = [
  { package: "₹5–9 LPA", role: "Vulnerability Assessor", level: "Entry" },
  { package: "₹6–12 LPA", role: "Penetration Tester", level: "Mid", popular: true as const },
  { package: "₹10–18 LPA", role: "Red Team Operator", level: "Mid" },
  { package: "₹12–22 LPA", role: "Application Security Tester", level: "Specialist" },
  { package: "₹22–40 LPA", role: "Lead Ethical Hacker", level: "Senior" },
] as const;

const PARTNER_NOW_STEPS = [
  { title: "Current cohort", benefit: "Seat students this cycle", height: 1 },
  { title: "Priority partnerships", benefit: "Early campus access", height: 2 },
  { title: "Future expansion", benefit: "Scale across departments", height: 3 },
  { title: "Long-term alliance", benefit: "Shared placement pipeline", height: 4 },
] as const;

const PARTNER_NOW_BENEFITS = [
  "Lock in scholarship seats early",
  "Align syllabus with industry labs",
  "Build a repeatable campus pipeline",
] as const;

const CHALLENGE_TAGS = [
  "Skill gaps",
  "Outdated labs",
  "Placement pressure",
  "Industry mismatch",
] as const;

const CHALLENGE_STATS = [
  { value: "1.5M+", label: "Unfilled cyber roles" },
  { value: "32%", label: "Salary growth YoY" },
  { value: "₹8 LPA", label: "Avg. mid-level package" },
] as const;

const STUDENT_GAINS = [
  { label: "Live security labs", Icon: IconBug },
  { label: "Industry mentors", Icon: IconUsers },
  { label: "Portfolio projects", Icon: IconBriefcase },
] as const;

const COLLEGE_GAINS_MINI = [
  { label: "Campus branding lift", Icon: IconAward },
  { label: "Placement-ready talent", Icon: IconTrend },
  { label: "Scholarship seats", Icon: IconShield },
] as const;

const COLLEGE_GAIN_CARDS = [
  { title: "Campus brand lift", Icon: IconAward },
  { title: "Scholarship seats", Icon: IconShield },
  { title: "Placement pipeline", Icon: IconBriefcase },
  { title: "Faculty industry link", Icon: IconUsers },
] as const;

const ROADMAP_STEPS = [
  {
    n: 1,
    title: "Campus briefing",
    hint: "Meet leadership & students",
    Icon: IconBuilding,
  },
  {
    n: 2,
    title: "Partnership MoU",
    hint: "Lock collaboration terms",
    Icon: IconFile,
  },
  {
    n: 3,
    title: "Selection exam",
    hint: "Merit rank on campus",
    Icon: IconPencil,
  },
  {
    n: 4,
    title: "Merit scholarships",
    hint: "Fund top performers",
    Icon: IconAward,
  },
  {
    n: 5,
    title: "Hybrid training",
    hint: "3.5 months · LLM + cyber",
    Icon: IconLaptop,
  },
  {
    n: 6,
    title: "Industry projects",
    hint: "Live security labs",
    Icon: IconCode,
  },
  {
    n: 7,
    title: "Final evaluation",
    hint: "Prove applied skills",
    Icon: IconClipboard,
  },
  {
    n: 8,
    title: "Confirm placement",
    hint: "Top 6 Syncpedia path",
    Icon: IconBriefcase,
  },
] as const;

const OUTCOMES = [
  {
    title: "Research portfolio",
    items: ["Applied scenario work", "Team project evidence", "Mentor-reviewed labs"],
    tone: "a" as const,
    step: "01",
    Icon: IconClipboard,
    blurb: "Proof of what you built, ready for mentors, recruiters, and interviews.",
  },
  {
    title: "Industry certificate",
    items: ["Program completion", "Skills validation", "College + Syncpedia recognition"],
    tone: "b" as const,
    step: "02",
    Icon: IconAward,
    blurb: "A credential that signals real LLM + cybersecurity capability.",
  },
  {
    title: "Placement pathway",
    items: ["Final assessment", "Top 6 priority track", "Syncpedia consideration"],
    tone: "c" as const,
    step: "03",
    Icon: IconBriefcase,
    blurb: "Top performers get priority consideration for Syncpedia roles.",
  },
] as const;

const PHOTO_GALLERY = [
  "/assets/partner/campus-talk.png",
  "/assets/partner/campus-meeting.png",
  "/assets/partner/extra-6.jpg",
  "/assets/partner/extra-1.jpg",
  "/assets/partner/extra-10.jpg",
  "/assets/partner/extra-3.jpg",
  "/assets/partner/extra-2.jpg",
  "/assets/partner/extra-7.jpg",
] as const;

const CLOSE_STEPS = [
  { n: 1, title: "Schedule discussion" },
  { n: 2, title: "Discuss eligibility" },
  { n: 3, title: "Finalize collaboration" },
  { n: 4, title: "Plan first cohort" },
] as const;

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
] as const;

const BENEFIT_CHIPS = [
  { title: "Learn", desc: "LLM + cyber skills", tone: "blue" },
  { title: "Build", desc: "Real-time labs", tone: "violet" },
  { title: "Secure", desc: "Ethical hacking", tone: "amber" },
  { title: "Team", desc: "3 per squad", tone: "green" },
  { title: "Place", desc: "Top 6 pathway", tone: "rose" },
] as const;

/**
 * NEW one-pager: Cybersecurity & Ethical Hacking Industry Partnership Program
 * All 12 sections complete.
 */
export default function CyberPartnershipPage() {
  return (
    <>
      {/* ========== SECTION 1 - Headline (top-tier collage hero) ========== */}
      <section className="pcy-section pcy-section--mint pcy-sketch-scene pcy-hero-scene" id="headline" aria-labelledby="pcy-hero-title">
        <SketchDecor variant="default" />
        <div className="pcy-inner pcy-inner--wide">
          <div className="pcy-hero">
            <div className="pcy-hero-copy">
              <p className="pcy-hero-brand">Syncpedia</p>
              <p className="pcy-hero-badge">
                <IconShield size={14} />
                Industry partnership · Campus to career
              </p>
              <h1 className="pcy-hero-title" id="pcy-hero-title">
                Cybersecurity &amp; Ethical Hacking{" "}
                <span className="pcy-em">Industry Partnership</span> Program
              </h1>
              <p className="pcy-hero-support">
                A campus-to-industry pathway that trains engineering talent on real security
                workflows, not classroom certificates alone.
              </p>
              <div className="pcy-btn-row">
                <Link className="pcy-btn pcy-btn--primary" href="/apply">
                  Apply For Program
                </Link>
                <a className="pcy-btn pcy-btn--secondary" href="#internship">
                  View program path
                </a>
              </div>
              <ul className="pcy-hero-proof" aria-label="Program highlights">
                <li>
                  <strong>3.5</strong>
                  <span>months</span>
                </li>
                <li>
                  <strong>Top 3</strong>
                  <span>fully funded</span>
                </li>
                <li>
                  <strong>Top 6</strong>
                  <span>placement track</span>
                </li>
              </ul>
            </div>

            <div className="pcy-hero-stage">
              <span className="pcy-hero-blob pcy-hero-blob--yellow" aria-hidden="true" />
              <span className="pcy-hero-blob pcy-hero-blob--green" aria-hidden="true" />
              <span className="pcy-hero-blob pcy-hero-blob--orange" aria-hidden="true" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className="pcy-hero-doodle pcy-hero-doodle--star" src="/assets/doodle-star.svg" alt="" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className="pcy-hero-doodle pcy-hero-doodle--spark" src="/assets/doodle-spark.svg" alt="" />

              <figure className="pcy-hero-frame pcy-hero-frame--back">
                <Image
                  src="/assets/partner/office-collab-1.png"
                  alt=""
                  width={320}
                  height={400}
                  aria-hidden
                />
              </figure>

              <figure className="pcy-hero-visual">
                <Image
                  src="/assets/partner/campus-lab-1.png"
                  alt="Syncpedia campus cybersecurity briefing in a college lab"
                  width={720}
                  height={540}
                  priority
                />
                <figcaption className="pcy-hero-visual-cap">Campus industry briefing</figcaption>
              </figure>

              <figure className="pcy-hero-frame pcy-hero-frame--mini">
                <Image
                  src="/assets/partner/hero-col-3.png"
                  alt=""
                  width={220}
                  height={180}
                  aria-hidden
                />
              </figure>

              <p className="pcy-hero-float-note" aria-hidden="true">
                Real labs. Real pathway.
              </p>
            </div>
          </div>

          <div className="pcy-glance">
            <div className="pcy-hero-cols" aria-label="Partnership moments">
              {HERO_COLS.map((item, i) => (
                <figure
                  key={item.src}
                  className="pcy-hero-col"
                  style={{ ["--i" as string]: String(i) }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={item.src}
                    alt={item.alt}
                    loading={i === 0 ? "eager" : "lazy"}
                  />
                  <figcaption className="pcy-hero-col-label">{item.label}</figcaption>
                </figure>
              ))}
            </div>
            <div className="pcy-stats" role="group" aria-label="Program at a glance">
              <div className="pcy-stat pcy-stat--a">
                <strong>3.5</strong>
                <span>Month program</span>
              </div>
              <div className="pcy-stat pcy-stat--b">
                <strong>Top 3</strong>
                <span>Fully funded seats</span>
              </div>
              <div className="pcy-stat pcy-stat--c">
                <strong>3–6</strong>
                <span>50% scholarship</span>
              </div>
              <div className="pcy-stat pcy-stat--d">
                <strong>Top 6</strong>
                <span>Confirm placement</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ========== SECTION 2 - We Build Technology. We Develop Talent. ========== */}
      <section className="pcy-section pcy-section--white pcy-sketch-scene" id="about" aria-labelledby="pcy-about-title">
        <SketchDecor variant="default" />
        <div className="pcy-inner">
          <header className="pcy-section-head pcy-section-head--center">
            <p className="pcy-eyebrow">About Syncpedia</p>
            <h2 className="pcy-h2" id="pcy-about-title">
              We Build Technology. We Develop <span className="pcy-em">Talent</span>.
            </h2>
            <p className="pcy-lead pcy-lead--center">
              Syncpedia Technologies builds AI-led products and trains campus talent for
              cybersecurity and ethical hacking careers.
            </p>
          </header>

          <ul className="pcy-cap-strip" aria-label="Syncpedia capabilities">
            {CAPABILITIES.map(({ label, src, alt }, i) => (
              <li key={label} className="pcy-cap" style={{ ["--i" as string]: i }}>
                <figure className="pcy-cap-card">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={src} alt={alt} loading="lazy" />
                  <figcaption className="pcy-cap-label">{label}</figcaption>
                </figure>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ========== SECTION 3 - AI shipping → security demand (cause → effect) ========== */}
      <section className="pcy-section pcy-section--mint pcy-sketch-scene" id="risk" aria-labelledby="pcy-risk-title">
        <SketchDecor variant="mint" />
        <div className="pcy-inner">
          <header className="pcy-section-head pcy-section-head--center">
            <p className="pcy-eyebrow">The industry shift</p>
            <h2 className="pcy-h2" id="pcy-risk-title">
              From AI-Built Products to <span className="pcy-em">Security Demand</span>
            </h2>
            <p className="pcy-lead pcy-lead--center">
              Faster AI shipping creates a security gap, and a career path for trained graduates.
            </p>
          </header>

          <ol className="pcy-chain" aria-label="From AI-built products to security demand">
            {RISK_CHAIN.map((step, i) => (
              <li key={step.title} className="pcy-chain-item">
                <article className={`pcy-chain-card${step.payoff ? " pcy-chain-card--payoff" : ""}`}>
                  <span className="pcy-chain-step">{step.n}</span>
                  <span className="pcy-chain-icon" aria-hidden="true">
                    <step.Icon size={22} />
                  </span>
                  <strong>{step.title}</strong>
                  <span className="pcy-chain-hint">{step.hint}</span>
                </article>
                {i < RISK_CHAIN.length - 1 ? (
                  <span className="pcy-chain-arrow" aria-hidden="true">
                    <IconArrowRight size={20} />
                  </span>
                ) : null}
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ========== Benefits of joining ========== */}
      <section className="pcy-section pcy-section--white pcy-sketch-scene" id="benefits" aria-labelledby="pcy-benefits-title">
        <SketchDecor variant="default" />
        <div className="pcy-inner">
          <header className="pcy-section-head pcy-section-head--center">
            <p className="pcy-eyebrow">Benefits of joining</p>
            <h2 className="pcy-h2" id="pcy-benefits-title">
              Learn. Build. Secure. <span className="pcy-em">Get placed.</span>
            </h2>
          </header>
          <div className="pcy-chip-row" aria-label="Program benefits">
            {BENEFIT_CHIPS.map((c) => (
              <article key={c.title} className={`pcy-chip-card pcy-chip-card--${c.tone}`}>
                <strong>{c.title}</strong>
                <span>{c.desc}</span>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ========== SECTION 4 - 3.5-Month Hybrid Internship ========== */}
      <section className="pcy-section pcy-section--white pcy-sketch-scene" id="internship" aria-labelledby="pcy-intern-title">
        <SketchDecor variant="side" />
        <div className="pcy-inner">
          <header className="pcy-section-head pcy-section-head--center">
            <p className="pcy-eyebrow">Program structure</p>
            <h2 className="pcy-h2" id="pcy-intern-title">
              3.5-Month (14-Week) <span className="pcy-em">Hybrid Internship</span>
            </h2>
            <p className="pcy-lead pcy-lead--center">
              One connected path from campus assessment to final evaluation.
            </p>
          </header>

          <ol className="pcy-path" aria-label="Internship stages">
            {INTERN_STAGES.map((stage, i) => (
              <li key={stage.title} className="pcy-path-step">
                <span className="pcy-path-node" aria-hidden="true">
                  <stage.Icon size={20} />
                </span>
                <strong>{stage.title}</strong>
                {i < INTERN_STAGES.length - 1 ? <span className="pcy-path-line" aria-hidden="true" /> : null}
              </li>
            ))}
          </ol>

          <div className="pcy-intern-split">
            <div className="pcy-card pcy-intern-highlights">
              <p className="pcy-eyebrow">Program highlights</p>
              <ul>
                {INTERN_HIGHLIGHTS.map(({ label, Icon }) => (
                  <li key={label}>
                    <span className="pcy-intern-hi-icon" aria-hidden="true">
                      <Icon size={18} />
                    </span>
                    <span>{label}</span>
                  </li>
                ))}
              </ul>
            </div>

            <aside className="pcy-card pcy-intern-waiver" aria-label="Merit fee waiver">
              <p className="pcy-eyebrow">Merit fee waiver</p>
              <h3>Top scorers earn seats</h3>
              <div className="pcy-waiver-rows">
                <div>
                  <strong>Ranks 1–3</strong>
                  <span>Fully funded</span>
                </div>
                <div>
                  <strong>Ranks 3–6</strong>
                  <span>50% scholarship</span>
                </div>
              </div>
              <p className="pcy-waiver-note">Based on the campus selection exam and available seats.</p>
            </aside>
          </div>
        </div>
      </section>

      {/* ========== SECTION 5 - Packages & Roles (Cyber | Ethical Hacking) ========== */}
      <section className="pcy-section pcy-section--mint pcy-sketch-scene" id="roles" aria-labelledby="pcy-roles-title">
        <SketchDecor variant="side" />
        <div className="pcy-inner pcy-inner--wide">
          <header className="pcy-section-head pcy-section-head--center">
            <p className="pcy-eyebrow">Career tracks</p>
            <h2 className="pcy-h2" id="pcy-roles-title">
              Packages &amp; <span className="pcy-em">Roles</span>
            </h2>
            <p className="pcy-lead pcy-lead--center">
              Typical package bands mapped to roles. Cybersecurity on the left, Ethical Hacking on
              the right.
            </p>
          </header>

          <div className="pcy-role-split">
            <article className="pcy-role-track pcy-role-track--cyber" aria-labelledby="pcy-cyber-track">
              <header className="pcy-role-track-head">
                <span className="pcy-role-track-icon" aria-hidden="true">
                  <IconLock size={22} />
                </span>
                <div>
                  <p className="pcy-role-track-kicker">Foundation track</p>
                  <h3 id="pcy-cyber-track">Cybersecurity</h3>
                </div>
              </header>
              <ul className="pcy-role-ladder">
                {CYBERSECURITY_ROLES.map((item) => (
                  <li key={item.role} className="pcy-role-row">
                    <span className="pcy-role-pkg">{item.package}</span>
                    <span className="pcy-role-arrow" aria-hidden="true">
                      <IconArrowRight size={16} />
                    </span>
                    <span className="pcy-role-name">
                      <strong>{item.role}</strong>
                      <small>{item.level}</small>
                    </span>
                  </li>
                ))}
              </ul>
            </article>

            <article className="pcy-role-track pcy-role-track--hack" aria-labelledby="pcy-hack-track">
              <header className="pcy-role-track-head">
                <span className="pcy-role-track-icon" aria-hidden="true">
                  <IconBug size={22} />
                </span>
                <div>
                  <p className="pcy-role-track-kicker">CEHP track</p>
                  <h3 id="pcy-hack-track">Ethical Hacking</h3>
                </div>
              </header>
              <ul className="pcy-role-ladder">
                {ETHICAL_HACKING_ROLES.map((item) => {
                  const isHot = "popular" in item && item.popular;
                  return (
                    <li key={item.role} className={`pcy-role-row${isHot ? " pcy-role-row--hot" : ""}`}>
                      <span className="pcy-role-pkg">{item.package}</span>
                      <span className="pcy-role-arrow" aria-hidden="true">
                        <IconArrowRight size={16} />
                      </span>
                      <span className="pcy-role-name">
                        <strong>{item.role}</strong>
                        <small>{item.level}</small>
                      </span>
                      {isHot ? <span className="pcy-role-hot">Most in-demand</span> : null}
                    </li>
                  );
                })}
              </ul>
            </article>
          </div>
        </div>
      </section>

      {/* ========== SECTION 6 - Why Partner Now ========== */}
      <section className="pcy-section pcy-section--white pcy-sketch-scene" id="why-now" aria-labelledby="pcy-whynow-title">
        <SketchDecor variant="climb" />
        <div className="pcy-inner">
          <header className="pcy-section-head">
            <p className="pcy-eyebrow">Timing</p>
            <h2 className="pcy-h2" id="pcy-whynow-title">
              Why Partner <span className="pcy-em">Now</span>
            </h2>
            <p className="pcy-lead">
              Partnership depth grows with every cohort. Start early to lead the alliance.
            </p>
          </header>

          <div className="pcy-urgency">
            <ol className="pcy-stairs" aria-label="Partnership urgency staircase">
              {PARTNER_NOW_STEPS.map((step) => (
                <li
                  key={step.title}
                  className="pcy-stair"
                  style={{ ["--stair" as string]: String(step.height) }}
                >
                  <div className="pcy-stair-bar">
                    <span className="pcy-stair-n">{step.height}</span>
                    <strong>{step.title}</strong>
                    <span>{step.benefit}</span>
                  </div>
                </li>
              ))}
            </ol>

            <aside className="pcy-card pcy-urgency-side">
              <p className="pcy-eyebrow">If you start now</p>
              <ul>
                {PARTNER_NOW_BENEFITS.map((b) => (
                  <li key={b}>
                    <span className="pcy-urgency-check" aria-hidden="true">
                      <IconCheck size={16} />
                    </span>
                    {b}
                  </li>
                ))}
              </ul>
            </aside>
          </div>
        </div>
      </section>

      {/* ========== SECTION 7 - The Challenge Every College Faces ========== */}
      <section className="pcy-section pcy-section--mint pcy-sketch-scene" id="challenge" aria-labelledby="pcy-challenge-title">
        <SketchDecor variant="mint" />
        <div className="pcy-inner">
          <header className="pcy-section-head pcy-section-head--center">
            <p className="pcy-eyebrow">Market reality</p>
            <h2 className="pcy-h2" id="pcy-challenge-title">
              The Challenge Every College <span className="pcy-em">Faces</span>
            </h2>
            <p className="pcy-lead pcy-lead--center">
              Campuses feel the gap. The numbers show why security talent wins.
            </p>
          </header>

          <ul className="pcy-tags" aria-label="Campus challenges">
            {CHALLENGE_TAGS.map((tag) => (
              <li key={tag} className="pcy-tag">
                {tag}
              </li>
            ))}
          </ul>

          <div className="pcy-stat-strip" role="group" aria-label="Industry statistics">
            {CHALLENGE_STATS.map((stat) => (
              <div key={stat.label} className="pcy-stat">
                <strong>{stat.value}</strong>
                <span>{stat.label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ========== SECTION 8 - Industry Partnership (full-width, no image) ========== */}
      <section className="pcy-section pcy-section--mint" id="partnership" aria-labelledby="pcy-partner-title">
        <div className="pcy-inner pcy-inner--wide pcy-partner">
          <header className="pcy-section-head pcy-section-head--center pcy-partner-head">
            <p className="pcy-eyebrow">How it works together</p>
            <h2 className="pcy-h2" id="pcy-partner-title">
              Industry <span className="pcy-em">Partnership</span>
            </h2>
            <p className="pcy-lead pcy-lead--center">
              Students and colleges both move forward on the same industry pathway.
            </p>
          </header>

          <div className="pcy-partner-board">
            <article className="pcy-partner-pane pcy-partner-pane--students">
              <div className="pcy-partner-pane-top">
                <span className="pcy-partner-pane-mark" aria-hidden="true">
                  <IconUsers size={22} />
                </span>
                <p className="pcy-gain-label">Students gain</p>
              </div>
              <ul>
                {STUDENT_GAINS.map(({ label, Icon }, i) => (
                  <li key={label}>
                    <span className="pcy-partner-item-n" aria-hidden="true">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <span className="pcy-partner-item-icon" aria-hidden="true">
                      <Icon size={18} />
                    </span>
                    <strong>{label}</strong>
                  </li>
                ))}
              </ul>
            </article>

            <div className="pcy-partner-join" aria-hidden="true">
              <span className="pcy-partner-join-ring">+</span>
              <span className="pcy-partner-join-label">together</span>
            </div>

            <article className="pcy-partner-pane pcy-partner-pane--college">
              <div className="pcy-partner-pane-top">
                <span className="pcy-partner-pane-mark" aria-hidden="true">
                  <IconBuilding size={22} />
                </span>
                <p className="pcy-gain-label">College gains</p>
              </div>
              <ul>
                {COLLEGE_GAINS_MINI.map(({ label, Icon }, i) => (
                  <li key={label}>
                    <span className="pcy-partner-item-n" aria-hidden="true">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <span className="pcy-partner-item-icon" aria-hidden="true">
                      <Icon size={18} />
                    </span>
                    <strong>{label}</strong>
                  </li>
                ))}
              </ul>
            </article>
          </div>

          <p className="pcy-partner-callout" role="note">
            <span className="pcy-partner-callout-tag">Real pathway</span>
            Not a classroom certification. An industry partnership with real labs and placement intent.
          </p>
        </div>
      </section>

      {/* ========== College Gains + campus gallery reel ========== */}
      <section className="pcy-section pcy-section--mint" id="college-gains" aria-labelledby="pcy-college-title">
        <div className="pcy-inner">
          <header className="pcy-section-head pcy-section-head--center">
            <p className="pcy-eyebrow">Institution outcomes</p>
            <h2 className="pcy-h2" id="pcy-college-title">
              College <span className="pcy-em">Gains</span>
            </h2>
            <p className="pcy-lead pcy-lead--center">
              Clear institutional wins, compact and consistent.
            </p>
          </header>

          <div className="pcy-oval-wrap" id="gallery">
            <PartnerMotionReel />
          </div>

          <div className="pcy-gain-cards pcy-gain-cards--fill" aria-label="College gains">
            {COLLEGE_GAIN_CARDS.map(({ title, Icon }) => (
              <article key={title} className="pcy-card pcy-gain-card">
                <span className="pcy-gain-card-icon" aria-hidden="true">
                  <Icon size={22} />
                </span>
                <h3>{title}</h3>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ========== SECTION 10 - Partnership Roadmap (sketch zigzag) ========== */}
      <section className="pcy-section pcy-section--white" id="roadmap" aria-labelledby="pcy-roadmap-title">
        <div className="pcy-inner pcy-inner--wide">
          <header className="pcy-section-head pcy-section-head--center">
            <p className="pcy-eyebrow">Journey</p>
            <h2 className="pcy-h2" id="pcy-roadmap-title">
              Partnership <span className="pcy-em">Roadmap</span>
            </h2>
            <p className="pcy-lead pcy-lead--center">
              One continuous path from first campus visit to confirmed placement.
            </p>
          </header>

          <div className="pcy-zigzag" aria-label="Eight-step partnership journey">
            <svg className="pcy-zigzag-doodle pcy-zigzag-doodle--tl" viewBox="0 0 48 48" aria-hidden="true">
              <path d="M8 36c6-14 16-22 32-28" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              <path d="M34 6l6 2l-3 6" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              <circle cx="12" cy="32" r="1.5" fill="currentColor" />
              <circle cx="18" cy="24" r="1.2" fill="currentColor" />
            </svg>
            <svg className="pcy-zigzag-doodle pcy-zigzag-doodle--br" viewBox="0 0 48 48" aria-hidden="true">
              <path d="M6 10c10 4 18 18 14 32" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              <path d="M10 38c8-2 16 2 22 8" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
              <circle cx="28" cy="28" r="1.4" fill="currentColor" />
            </svg>

            <ol className="pcy-zigzag-row pcy-zigzag-row--ltr">
              {ROADMAP_STEPS.slice(0, 4).map((step) => (
                <li key={step.n} className={`pcy-zigzag-step${step.n === 8 ? " pcy-zigzag-step--end" : ""}`}>
                  <span className="pcy-zigzag-node">
                    <span className="pcy-zigzag-n">{step.n}</span>
                    <span className="pcy-zigzag-icon" aria-hidden="true">
                      <step.Icon size={22} />
                    </span>
                  </span>
                  <strong>{step.title}</strong>
                  <SketchSquiggle />
                  <span className="pcy-zigzag-hint">{step.hint}</span>
                </li>
              ))}
            </ol>

            <div className="pcy-zigzag-turn" aria-hidden="true">
              <svg className="pcy-zigzag-turn-sketch" viewBox="0 0 40 72" preserveAspectRatio="none">
                <path
                  d="M20 2 C18 18, 28 28, 20 38 C12 48, 22 58, 20 70"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeDasharray="3 5"
                />
              </svg>
              <span className="pcy-zigzag-turn-arrow">
                <IconArrowRight size={16} />
              </span>
            </div>

            <ol className="pcy-zigzag-row pcy-zigzag-row--rtl">
              {ROADMAP_STEPS.slice(4).map((step) => (
                <li
                  key={step.n}
                  className={`pcy-zigzag-step${step.n === 8 ? " pcy-zigzag-step--end" : ""}`}
                >
                  <span className="pcy-zigzag-node">
                    <span className="pcy-zigzag-n">{step.n}</span>
                    <span className="pcy-zigzag-icon" aria-hidden="true">
                      <step.Icon size={22} />
                    </span>
                  </span>
                  <strong>{step.title}</strong>
                  <SketchSquiggle />
                  <span className="pcy-zigzag-hint">{step.hint}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* ========== SECTION 11 - Career Outcomes (editorial stack, not cards) ========== */}
      <section className="pcy-section pcy-section--white" id="outcomes" aria-labelledby="pcy-outcomes-title">
        <div className="pcy-inner pcy-inner--wide">
          <div className="pcy-outcomes-shell">
            <header className="pcy-outcomes-intro">
              <p className="pcy-eyebrow">After the program</p>
              <h2 className="pcy-h2" id="pcy-outcomes-title">
                Clear outcomes for <span className="pcy-em">every student</span>
              </h2>
              <p className="pcy-lead">
                Finish with a portfolio, a recognized certificate, and a real shot at Syncpedia
                placement, not just a completion badge.
              </p>
              <svg className="pcy-outcomes-scribble" viewBox="0 0 160 28" aria-hidden="true">
                <path
                  d="M4 18 C28 4, 48 24, 72 12 S110 6, 132 16 S148 22, 156 10"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                />
              </svg>
            </header>

            <ol className="pcy-outcome-stack">
              {OUTCOMES.map(({ title, items, tone, step, Icon, blurb }, i) => (
                <li key={title} className={`pcy-outcome-row pcy-outcome-row--${tone}`}>
                  <span className="pcy-outcome-watermark" aria-hidden="true">
                    {step}
                  </span>
                  <div className="pcy-outcome-row-main">
                    <span className="pcy-outcome-stamp" aria-hidden="true">
                      <Icon size={26} />
                    </span>
                    <div className="pcy-outcome-copy">
                      <p className="pcy-outcome-kicker">Outcome {step}</p>
                      <h3>{title}</h3>
                      <p>{blurb}</p>
                    </div>
                  </div>
                  <ul className="pcy-outcome-chips" aria-label={`${title} includes`}>
                    {items.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                  {i < OUTCOMES.length - 1 ? (
                    <span className="pcy-outcome-flow" aria-hidden="true">
                      <IconArrowRight size={18} />
                    </span>
                  ) : null}
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* ========== Photo gallery grid ========== */}
      <section className="pcy-section pcy-section--white" id="campus-gallery" aria-labelledby="pcy-photos-title">
        <div className="pcy-inner pcy-inner--wide">
          <header className="pcy-section-head pcy-section-head--center">
            <p className="pcy-eyebrow">Gallery</p>
            <h2 className="pcy-h2" id="pcy-photos-title">
              Campus visits, labs, mentoring, <span className="pcy-em">assessments</span>
            </h2>
          </header>
          <div className="pcy-photo-gallery">
            {PHOTO_GALLERY.map((src, i) => (
              <figure className="pcy-photo-card" key={src}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={src} alt="" loading={i < 4 ? "eager" : "lazy"} />
              </figure>
            ))}
          </div>
        </div>
      </section>

      {/* ========== SECTION 12 - Closing CTA ========== */}
      <section className="pcy-section pcy-section--white pcy-sketch-scene" id="contact" aria-labelledby="pcy-close-title">
        <SketchDecor variant="close" />
        <div className="pcy-inner pcy-close">
          <header className="pcy-section-head pcy-section-head--center">
            <p className="pcy-eyebrow">Next step</p>
            <h2 className="pcy-h2" id="pcy-close-title">
              Let&apos;s Build <span className="pcy-em">Industry-Ready Graduates</span> Together
            </h2>
          </header>

          <ol className="pcy-mini-path" aria-label="How we start">
            {CLOSE_STEPS.map((step, i) => (
              <li key={step.n} className="pcy-mini-step">
                <span className="pcy-mini-n">{step.n}</span>
                <strong>{step.title}</strong>
                {i < CLOSE_STEPS.length - 1 ? (
                  <span className="pcy-mini-arrow" aria-hidden="true">
                    <IconArrowRight size={16} />
                  </span>
                ) : null}
              </li>
            ))}
          </ol>

          <div className="pcy-contact-row">
            <a className="pcy-card pcy-contact-card" href="mailto:partnerships@syncpedia.in">
              <span className="pcy-contact-icon" aria-hidden="true">
                <IconMail size={22} />
              </span>
              <div>
                <strong>Email</strong>
                <span>partnerships@syncpedia.in</span>
              </div>
            </a>
            <a className="pcy-card pcy-contact-card" href="tel:+919032452123">
              <span className="pcy-contact-icon" aria-hidden="true">
                <IconPhone size={22} />
              </span>
              <div>
                <strong>Phone</strong>
                <span>+91 90324 52123</span>
              </div>
            </a>
          </div>

          <p className="pcy-tagline">
            Syncpedia Technologies. Cybersecurity talent, built with colleges.
          </p>

          <div className="pcy-btn-row pcy-btn-row--center">
            <Link className="pcy-btn pcy-btn--primary" href="/apply">
              Apply For Program
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
