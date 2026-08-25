"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState, type ReactNode } from "react";
import { apiPost } from "@/lib/api";
import { buildLeadAttribution } from "@/lib/lead-attribution";
import { newMetaEventId, readMetaCookies, trackMetaPixel } from "@/components/MetaPixel";
import { SITE } from "@/lib/site";
import { useTurnstileToken } from "@/components/contact/useTurnstileToken";

const DOMAINS = [
  "Artificial Intelligence / ML",
  "Full-Stack / Web",
  "Data Science / Analytics",
  "Cyber Security / Ethical Hacking",
  "Cloud / DevOps",
  "UI / UX Design",
  "Digital Marketing",
  "Mobile / Android",
  "Business / Soft skills",
  "Other",
] as const;

const MOTIVATIONS = [
  "Giving back to the community",
  "Building a personal brand",
  "To make passive income",
  "I enjoy teaching",
  "Self-improvement / stay updated",
  "Others",
] as const;

const FOLLOWERS = [
  "Less than 2,000 followers",
  "2,000–10,000 followers",
  "10,000–50,000 followers",
  "More than 50,000 followers",
] as const;

const EXPERIENCE = ["0–2 years", "3–5 years", "5–10 years", "10+ years"] as const;

type Answers = {
  name: string;
  email: string;
  phone: string;
  domain: string;
  companies: string;
  experience: string;
  priorTeaching: string;
  topic: string;
  teachingMode: string;
  motivations: string[];
  followers: string;
  linkedin: string;
  twitter: string;
  note: string;
};

const EMPTY: Answers = {
  name: "",
  email: "",
  phone: "",
  domain: "",
  companies: "",
  experience: "",
  priorTeaching: "",
  topic: "",
  teachingMode: "",
  motivations: [],
  followers: "",
  linkedin: "",
  twitter: "",
  note: "",
};

function normalizePhone(raw: string): string {
  const digits = String(raw || "").replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) return digits.slice(2);
  if (digits.length === 11 && digits.startsWith("0")) return digits.slice(1);
  return digits;
}

const STEPS = [
  {
    id: "companies",
    title: "Companies that you have worked at",
    nudge: "Every journey starts somewhere — list the places that shaped you.",
    required: true,
  },
  {
    id: "experience",
    title: "How many years of experience do you have?",
    nudge: "There’s a Syncpedia learner waiting for your kind of experience.",
    required: true,
  },
  {
    id: "priorTeaching",
    title: "Do you have prior teaching or mentoring experience?",
    nudge: "First-time mentors are welcome — passion matters.",
    required: true,
  },
  {
    id: "topic",
    title: "What topic do you want to teach?",
    nudge: "Be specific — clarity helps learners trust you faster.",
    required: true,
  },
  {
    id: "teachingMode",
    title: "Preferred teaching mode",
    nudge: "Choose what feels natural — we’ll match the right batches.",
    required: true,
  },
  {
    id: "motivations",
    title: "What’s your biggest motivation for teaching at Syncpedia?",
    nudge: "Pick all that fit — honest reasons build better classrooms.",
    required: true,
  },
  {
    id: "followers",
    title: "How many followers do you have on social media cumulatively?",
    nudge: "Reach helps, but skills and heart matter more.",
    required: true,
  },
  {
    id: "linkedin",
    title: "Link to your LinkedIn profile",
    nudge: "Helps our team verify your professional story.",
    required: true,
  },
  {
    id: "twitter",
    title: "Link to your Twitter / X profile (or type NA)",
    nudge: "Optional social proof — skip with NA if you don’t use it.",
    required: true,
  },
  {
    id: "note",
    title: "Anything else you’d like Syncpedia to know?",
    nudge: "Last step — leave a short note, or type NA to finish.",
    required: true,
  },
] as const;

type StepId = (typeof STEPS)[number]["id"];

function MentorAuthChrome({
  children,
  title,
}: {
  children: ReactNode;
  title: string;
}) {
  return (
    <div className="auth-page auth-page--mocco mentor-auth-page mentor-auth-page--form-only">
      <header className="auth-header">
        <Link className="brand auth-brand" href={SITE.url} aria-label="Syncpedia website">
          <Image src="/assets/brand/lockup-orange-dark.png" alt="Syncpedia" width={168} height={44} priority />
        </Link>
        <Link className="auth-close" href={SITE.url} aria-label="Close">
          ×
        </Link>
      </header>

      <main className="auth-shell auth-shell--roomy auth-shell--form-only">
        <section className="auth-panel auth-panel--solo">
          <div className="auth-form-wrap auth-form-wrap--roomy mentor-auth-panel">
            <h1>{title}</h1>
            {children}
          </div>
        </section>
      </main>
    </div>
  );
}

export function MentorApplyForm() {
  const { Host, getToken, enabled } = useTurnstileToken();
  const [phase, setPhase] = useState<"gate" | "wizard" | "done">("gate");
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Answers>(EMPTY);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);

  const total = STEPS.length;
  const progress = useMemo(() => ((step + 1) / total) * 100, [step, total]);
  const current = STEPS[step]!;

  function setField<K extends keyof Answers>(key: K, value: Answers[K]) {
    setAnswers((prev) => ({ ...prev, [key]: value }));
    setStatus("");
  }

  function toggleMotivation(value: string) {
    setAnswers((prev) => {
      const has = prev.motivations.includes(value);
      return {
        ...prev,
        motivations: has ? prev.motivations.filter((m) => m !== value) : [...prev.motivations, value],
      };
    });
    setStatus("");
  }

  function validateGate(): boolean {
    const name = answers.name.trim();
    const email = answers.email.trim().toLowerCase();
    const phone = normalizePhone(answers.phone);
    if (name.length < 2) {
      setStatus("Please enter your full name.");
      return false;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setStatus("Please enter a valid email address.");
      return false;
    }
    if (!/^[6-9]\d{9}$/.test(phone)) {
      setStatus("Please enter a valid 10-digit mobile number.");
      return false;
    }
    if (!answers.domain) {
      setStatus("Please select a domain.");
      return false;
    }
    setAnswers((prev) => ({ ...prev, email, phone }));
    return true;
  }

  function validateStep(id: StepId): boolean {
    switch (id) {
      case "companies":
        if (!answers.companies.trim()) {
          setStatus("Please share the companies you’ve worked at.");
          return false;
        }
        return true;
      case "experience":
        if (!answers.experience) {
          setStatus("Please select your experience.");
          return false;
        }
        return true;
      case "priorTeaching":
        if (!answers.priorTeaching) {
          setStatus("Please choose Yes or No.");
          return false;
        }
        return true;
      case "topic":
        if (!answers.topic.trim()) {
          setStatus("Please tell us the topic you want to teach.");
          return false;
        }
        return true;
      case "teachingMode":
        if (!answers.teachingMode) {
          setStatus("Please pick a teaching mode.");
          return false;
        }
        return true;
      case "motivations":
        if (!answers.motivations.length) {
          setStatus("Please select at least one motivation.");
          return false;
        }
        return true;
      case "followers":
        if (!answers.followers) {
          setStatus("Please select a follower range.");
          return false;
        }
        return true;
      case "linkedin":
        if (!answers.linkedin.trim()) {
          setStatus("Please add your LinkedIn URL (or portfolio).");
          return false;
        }
        return true;
      case "twitter":
        if (!answers.twitter.trim()) {
          setStatus("Add a Twitter/X link, or type NA.");
          return false;
        }
        return true;
      case "note":
        if (!answers.note.trim()) {
          setStatus("Add a short note, or type NA.");
          return false;
        }
        return true;
      default:
        return true;
    }
  }

  async function submitAll() {
    setBusy(true);
    setStatus("");

    const attr = buildLeadAttribution("mentor-apply-wizard", {
      page: "/mentor-apply",
      label: "mentor_apply",
      extra: { domain: answers.domain, teachingMode: answers.teachingMode },
    });

    let turnstileToken: string | null = null;
    if (enabled) {
      try {
        turnstileToken = await getToken("mentor_apply");
      } catch {
        console.error("[Syncpedia] turnstile mentor_apply");
        setStatus("Something went wrong. Please try again shortly.");
        setBusy(false);
        return;
      }
    }

    const eventId = newMetaEventId();
    const cookies = readMetaCookies();
    trackMetaPixel(
      "SubmitApplication",
      { content_name: answers.domain || "mentor", content_category: "mentor" },
      eventId,
    );

    const result = await apiPost<{ ok?: boolean; id?: string }>("/api/leads", {
      type: "mentor_apply",
      name: answers.name.trim(),
      email: answers.email.trim().toLowerCase(),
      phone: normalizePhone(answers.phone),
      intent: "mentor",
      course: answers.domain,
      source: attr.source,
      referrer: attr.referrer,
      userAgent: attr.userAgent,
      utm: attr.utm,
      eventId,
      eventSourceUrl:
        typeof window !== "undefined" ? window.location.href : "https://www.syncpedia.in/mentor-apply",
      fbp: cookies.fbp,
      fbc: cookies.fbc,
      details: {
        ...attr.details,
        domain: answers.domain,
        companies: answers.companies.trim(),
        experienceYears: answers.experience,
        priorTeaching: answers.priorTeaching,
        topic: answers.topic.trim(),
        teachingMode: answers.teachingMode,
        motivations: answers.motivations,
        followers: answers.followers,
        linkedin: answers.linkedin.trim(),
        twitter: answers.twitter.trim(),
        bio: answers.note.trim(),
        company: answers.companies.trim(),
        eventId,
      },
      ...(turnstileToken ? { turnstileToken } : {}),
    });

    if (!result.ok) {
      setStatus(result.error);
      setBusy(false);
      return;
    }

    setPhase("done");
    setBusy(false);
  }

  function onStart() {
    if (!validateGate()) return;
    setPhase("wizard");
    setStep(0);
    setStatus("");
  }

  function onNext() {
    if (!validateStep(current.id)) return;
    if (step >= total - 1) {
      void submitAll();
      return;
    }
    setStep((s) => s + 1);
    setStatus("");
  }

  function onBack() {
    setStatus("");
    if (step === 0) {
      setPhase("gate");
      return;
    }

    setStep((s) => s - 1);
  }

  if (phase === "done") {
    return (
      <MentorAuthChrome title="You’re in the pipeline">
        <p className="auth-sub mentor-auth-sub">
          Our team will review your answers and reach out by phone or email. There’s no mentor
          dashboard or login — we’ll guide you if you’re selected.
        </p>
        <div className="mentor-auth-cta-stack">
          <Link className="mentor-auth-cta mentor-auth-cta--primary" href="/">
            Back to home
          </Link>
        </div>
      </MentorAuthChrome>
    );
  }

  if (phase === "gate") {
    return (
      <MentorAuthChrome title="Let’s get you started!">
        {Host}
        <p className="auth-sub mentor-auth-sub">
          A few basics first — then a short guided application.
        </p>

        <form
          className="mentor-auth-form"
          onSubmit={(e) => {
            e.preventDefault();
            onStart();
          }}
        >
          <label className="mentor-auth-field">
            <span className="mentor-auth-label">
              Name
              <span className="mentor-auth-req" aria-hidden="true">
                *
              </span>
            </span>
            <input
              value={answers.name}
              onChange={(e) => setField("name", e.target.value)}
              placeholder="Your full name"
              autoComplete="name"
            />
          </label>

          <label className="mentor-auth-field">
            <span className="mentor-auth-label">
              Email
              <span className="mentor-auth-req" aria-hidden="true">
                *
              </span>
            </span>
            <input
              type="email"
              value={answers.email}
              onChange={(e) => setField("email", e.target.value)}
              placeholder="you@email.com"
              autoComplete="email"
            />
          </label>

          <label className="mentor-auth-field">
            <span className="mentor-auth-label">
              Phone
              <span className="mentor-auth-req" aria-hidden="true">
                *
              </span>
            </span>
            <div className="mentor-phone-row">
              <span className="mentor-phone-cc" aria-hidden="true">
                +91
              </span>
              <input
                type="tel"
                value={answers.phone}
                onChange={(e) => setField("phone", e.target.value)}
                placeholder="10-digit mobile"
                autoComplete="tel"
              />
            </div>
          </label>

          <label className="mentor-auth-field">
            <span className="mentor-auth-label">
              Which domain are you experienced in?
              <span className="mentor-auth-req" aria-hidden="true">
                *
              </span>
            </span>
            <select
              className="mentor-auth-select"
              value={answers.domain}
              onChange={(e) => setField("domain", e.target.value)}
            >
              <option value="" disabled>
                Select a domain
              </option>
              {DOMAINS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </label>

          <div className="mentor-auth-cta-stack mentor-auth-cta-stack--form">
            <button type="submit" className="mentor-auth-cta mentor-auth-cta--primary" disabled={busy}>
              Start application
            </button>
          </div>

          {status ? (
            <p className="mentor-wizard-status" role="status">
              {status}
            </p>
          ) : null}
          <p className="mentor-gate-note">Applications go to the Syncpedia admin team. No mentor login.</p>
        </form>
      </MentorAuthChrome>
    );
  }

  return (
    <div className="mentor-wizard">
      {Host}
      <div className="mentor-wizard-top">
        <p className="mentor-wizard-progress-label">
          Question {step + 1} / {total}
        </p>
        <div className="mentor-wizard-bar" aria-hidden="true">
          <span style={{ width: `${progress}%` }} />
        </div>
      </div>

      <div className="mentor-wizard-body">
        <p className="mentor-wizard-nudge">{current.nudge}</p>
        <h2>
          {current.required ? <span className="mentor-req">*</span> : null}
          {current.title}
        </h2>

        {current.id === "companies" ? (
          <input
            className="mentor-wizard-input"
            value={answers.companies}
            onChange={(e) => setField("companies", e.target.value)}
            placeholder="e.g. Amazon, Syncpedia, freelancing…"
            autoFocus
          />
        ) : null}

        {current.id === "experience" ? (
          <div className="mentor-choice-list" role="radiogroup" aria-label="Years of experience">
            {EXPERIENCE.map((opt) => (
              <label key={opt} className={`mentor-choice${answers.experience === opt ? " is-on" : ""}`}>
                <input
                  type="radio"
                  name="experience"
                  checked={answers.experience === opt}
                  onChange={() => setField("experience", opt)}
                />
                <span>{opt}</span>
              </label>
            ))}
          </div>
        ) : null}

        {current.id === "priorTeaching" ? (
          <div className="mentor-choice-list" role="radiogroup" aria-label="Prior teaching">
            {["Yes", "No"].map((opt) => (
              <label key={opt} className={`mentor-choice${answers.priorTeaching === opt ? " is-on" : ""}`}>
                <input
                  type="radio"
                  name="priorTeaching"
                  checked={answers.priorTeaching === opt}
                  onChange={() => setField("priorTeaching", opt)}
                />
                <span>{opt}</span>
              </label>
            ))}
          </div>
        ) : null}

        {current.id === "topic" ? (
          <input
            className="mentor-wizard-input"
            value={answers.topic}
            onChange={(e) => setField("topic", e.target.value)}
            placeholder="e.g. Full-stack web, Ethical hacking, Power BI…"
            autoFocus
          />
        ) : null}

        {current.id === "teachingMode" ? (
          <div className="mentor-choice-list" role="radiogroup" aria-label="Teaching mode">
            {(
              [
                ["online", "Online"],
                ["offline", "Offline"],
                ["hybrid", "Hybrid"],
              ] as const
            ).map(([value, label]) => (
              <label key={value} className={`mentor-choice${answers.teachingMode === value ? " is-on" : ""}`}>
                <input
                  type="radio"
                  name="teachingMode"
                  checked={answers.teachingMode === value}
                  onChange={() => setField("teachingMode", value)}
                />
                <span>{label}</span>
              </label>
            ))}
          </div>
        ) : null}

        {current.id === "motivations" ? (
          <div className="mentor-choice-list" role="group" aria-label="Motivations">
            {MOTIVATIONS.map((opt) => (
              <label
                key={opt}
                className={`mentor-choice mentor-choice-check${answers.motivations.includes(opt) ? " is-on" : ""}`}
              >
                <input
                  type="checkbox"
                  checked={answers.motivations.includes(opt)}
                  onChange={() => toggleMotivation(opt)}
                />
                <span>{opt}</span>
              </label>
            ))}
          </div>
        ) : null}

        {current.id === "followers" ? (
          <div className="mentor-choice-list" role="radiogroup" aria-label="Followers">
            {FOLLOWERS.map((opt) => (
              <label key={opt} className={`mentor-choice${answers.followers === opt ? " is-on" : ""}`}>
                <input
                  type="radio"
                  name="followers"
                  checked={answers.followers === opt}
                  onChange={() => setField("followers", opt)}
                />
                <span>{opt}</span>
              </label>
            ))}
          </div>
        ) : null}

        {current.id === "linkedin" ? (
          <input
            className="mentor-wizard-input"
            value={answers.linkedin}
            onChange={(e) => setField("linkedin", e.target.value)}
            placeholder="https://www.linkedin.com/in/…"
            autoFocus
          />
        ) : null}

        {current.id === "twitter" ? (
          <input
            className="mentor-wizard-input"
            value={answers.twitter}
            onChange={(e) => setField("twitter", e.target.value)}
            placeholder="https://x.com/… or NA"
            autoFocus
          />
        ) : null}

        {current.id === "note" ? (
          <textarea
            className="mentor-wizard-input mentor-wizard-textarea"
            rows={4}
            value={answers.note}
            onChange={(e) => setField("note", e.target.value)}
            placeholder="A short note for our team — or type NA"
            autoFocus
          />
        ) : null}

        <div className="mentor-wizard-nav">
          <button type="button" className="button mentor-nav-btn" onClick={onBack} disabled={busy}>
            Back
          </button>
          <button
            type="button"
            className="button mentor-nav-btn mentor-nav-btn-primary"
            onClick={onNext}
            disabled={busy}
          >
            {busy ? "Submitting…" : step >= total - 1 ? "Submit" : "Next"}
          </button>
        </div>
        {status ? (
          <p className="mentor-wizard-status" role="status">
            {status}
          </p>
        ) : null}
      </div>

      <div className="mentor-wizard-foot">
        <Image src="/assets/brand/lockup-orange-dark.png" alt="Syncpedia" width={120} height={32} />
      </div>
    </div>
  );
}
