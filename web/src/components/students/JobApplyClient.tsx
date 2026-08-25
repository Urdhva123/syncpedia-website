"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useTurnstileToken } from "@/components/contact/useTurnstileToken";
import { getJob, type Job } from "@/data/jobs";
import { appsApiBase } from "@/lib/api";
import {
  ALLOWED_RESUME_MIME,
  draftStorageKey,
  EMPTY_DRAFT,
  EXPERIENCE_LEVELS,
  GENDERS,
  HEAR_ABOUT,
  MAX_RESUME_BYTES,
  QUALIFICATIONS,
  todayIsoDate,
  validateStep1,
  validateStep2,
  validateStep3,
  type FieldErrors,
  type JobApplicationDraft,
} from "@/lib/job-application";
import { buildLeadAttribution } from "@/lib/lead-attribution";
import { readStudentSession, type StudentSession } from "@/lib/session";
import { newMetaEventId, readMetaCookies, trackMetaPixel } from "@/components/MetaPixel";
import { StudentProfileGate } from "@/components/students/StudentProfileGate";

const SAFE = "Something went wrong. Please try again shortly.";

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("read failed"));
    reader.readAsDataURL(file);
  });
}

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <span className="apply-field-error" role="alert">
      {message}
    </span>
  );
}

export function JobApplyClient() {
  const router = useRouter();
  const params = useSearchParams();
  const jobId = params.get("job") || "";
  const { Host, getToken, enabled } = useTurnstileToken();

  const [job, setJob] = useState<Job | null>(() => getJob(jobId) || null);
  const [jobLoading, setJobLoading] = useState(!getJob(jobId));
  const [step, setStep] = useState(1);
  const [maxReached, setMaxReached] = useState(1);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [sessionToken, setSessionToken] = useState("");
  const [session, setSession] = useState<StudentSession | null>(null);
  const [profileReady, setProfileReady] = useState(false);
  const [draft, setDraft] = useState<JobApplicationDraft>(EMPTY_DRAFT);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [jobOpen, setJobOpen] = useState(false);
  const [resumeBusy, setResumeBusy] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const s = readStudentSession();
    if (!s) {
      router.replace(`/students/login?next=${encodeURIComponent(`/students/job-apply?job=${jobId}`)}`);
      return;
    }
    setSession(s);
    setSessionToken(s.token);

    let cancelled = false;
    (async () => {
      let resolved = getJob(jobId) || null;
      try {
        const res = await fetch(`${appsApiBase()}/api/jobs`);
        const data = (await res.json().catch(() => ({}))) as { jobs?: Job[] };
        if (res.ok && Array.isArray(data.jobs)) {
          const found = data.jobs.find((j) => j.id === jobId);
          if (found) resolved = found as Job;
        }
      } catch {
        /* keep static */
      }
      if (cancelled) return;
      if (!resolved) {
        router.replace("/students/dashboard?panel=jobs-panel");
        return;
      }
      setJob(resolved);
      setJobLoading(false);

      let next: JobApplicationDraft = {
        ...EMPTY_DRAFT,
        fullName: s.name || "",
        email: s.email || "",
      };
      try {
        const raw = localStorage.getItem(draftStorageKey(jobId));
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<JobApplicationDraft> & { step?: number; maxReached?: number };
          next = { ...next, ...parsed, email: s.email || parsed.email || "" };
          if (typeof parsed.step === "number" && parsed.step >= 1 && parsed.step <= 3) setStep(parsed.step);
          if (typeof parsed.maxReached === "number") setMaxReached(Math.max(1, Math.min(3, parsed.maxReached)));
        }
      } catch {
        /* ignore */
      }
      setDraft(next);
      setHydrated(true);
    })();

    return () => {
      cancelled = true;
    };
  }, [jobId, router]);

  useEffect(() => {
    if (!hydrated || !jobId || submitted) return;
    try {
      localStorage.setItem(
        draftStorageKey(jobId),
        JSON.stringify({ ...draft, step, maxReached }),
      );
    } catch {
      /* ignore */
    }
  }, [draft, step, maxReached, jobId, hydrated, submitted]);

  const setField = useCallback(<K extends keyof JobApplicationDraft>(key: K, value: JobApplicationDraft[K]) => {
    setDraft((d) => ({ ...d, [key]: value }));
    setErrors((e) => {
      if (!e[key]) return e;
      const next = { ...e };
      delete next[key];
      return next;
    });
  }, []);

  const goStep = (n: number) => {
    if (n < 1 || n > 3) return;
    if (n > maxReached) return;
    setErrors({});
    setStatus("");
    setStep(n);
  };

  const continueFrom = (current: 1 | 2) => {
    const errs = current === 1 ? validateStep1(draft) : validateStep2(draft);
    setErrors(errs);
    if (Object.keys(errs).length) {
      setStatus("Please fix the highlighted fields.");
      return;
    }
    const next = (current + 1) as 2 | 3;
    setMaxReached((m) => Math.max(m, next));
    setStatus("");
    setStep(next);
  };

  async function onResumeChange(file: File | null) {
    if (!file) {
      setField("resumeBase64", "");
      setField("resumeName", "");
      setField("resumeMime", "");
      return;
    }
    if (!ALLOWED_RESUME_MIME.has(file.type) && !/\.(pdf|doc|docx)$/i.test(file.name)) {
      setErrors((e) => ({ ...e, resumeName: "Upload a PDF or Word resume only" }));
      return;
    }
    if (file.size > MAX_RESUME_BYTES) {
      setErrors((e) => ({ ...e, resumeName: "Resume must be under 5 MB" }));
      return;
    }
    setResumeBusy(true);
    try {
      const b64 = await fileToBase64(file);
      setDraft((d) => ({
        ...d,
        resumeBase64: b64,
        resumeName: file.name,
        resumeMime: file.type || "application/pdf",
      }));
      setErrors((e) => {
        const next = { ...e };
        delete next.resumeName;
        return next;
      });
    } catch {
      setErrors((e) => ({ ...e, resumeName: "Could not read that file. Try again." }));
    } finally {
      setResumeBusy(false);
    }
  }

  async function onSubmit() {
    const errs = { ...validateStep1(draft), ...validateStep2(draft), ...validateStep3(draft) };
    setErrors(errs);
    if (Object.keys(errs).length) {
      setStatus("Please fix the highlighted fields.");
      if (errs.fullName || errs.phone || errs.email || errs.city || errs.dob) setStep(1);
      else if (errs.qualification || errs.college || errs.experienceLevel || errs.resumeName || errs.salesBd) setStep(2);
      return;
    }
    if (!job) return;

    setBusy(true);
    setStatus("Submitting…");
    try {
      let turnstileToken: string | null = null;
      if (enabled) {
        try {
          turnstileToken = await getToken("job_apply");
        } catch {
          console.error("[Syncpedia] job apply turnstile");
          setStatus(SAFE);
          setBusy(false);
          return;
        }
      }

      const attr = buildLeadAttribution("job-apply", {
        page: `/students/job-apply?job=${encodeURIComponent(job.id)}`,
        label: "job-apply",
        extra: { jobId: job.id, jobTitle: job.title },
      });

      const eventId = newMetaEventId();
      const cookies = readMetaCookies();
      trackMetaPixel(
        "SubmitApplication",
        { content_name: job.title, content_ids: [job.id], content_category: "job" },
        eventId,
      );

      const payload: Record<string, unknown> = {
        jobId: job.id,
        jobTitle: job.title,
        fullName: draft.fullName.trim(),
        phone: draft.phone.trim(),
        email: draft.email.trim(),
        city: draft.city.trim(),
        dob: draft.dob,
        gender: draft.gender,
        qualification: draft.qualification,
        college: draft.college.trim(),
        fieldOfStudy: draft.fieldOfStudy.trim(),
        experienceLevel: draft.experienceLevel,
        salesBd: draft.salesBd,
        salesBdNotes: draft.salesBdNotes.trim(),
        resumeBase64: draft.resumeBase64,
        resumeName: draft.resumeName,
        resumeMime: draft.resumeMime,
        portfolio: draft.portfolio.trim(),
        motivation: draft.motivation.trim(),
        officeOk: draft.officeOk,
        joiningDate: draft.joiningDate,
        expectedPay: draft.expectedPay.trim(),
        hearAbout: draft.hearAbout,
        consent: draft.consent,
        honeypot: "",
        sourcePage: attr.source,
        referrer: attr.referrer,
        userAgent: attr.userAgent,
        utm: attr.utm,
        attribution: attr.details,
        eventId,
        eventSourceUrl: typeof window !== "undefined" ? window.location.href : undefined,
        fbp: cookies.fbp,
        fbc: cookies.fbc,
      };
      if (turnstileToken) payload.turnstileToken = turnstileToken;

      const res = await fetch(`${appsApiBase()}/api/applications`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Applicant-Token": sessionToken,
        },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        console.error("[Syncpedia] application");
        setStatus(SAFE);
        setBusy(false);
        return;
      }
      const data = (await res.json().catch(() => ({}))) as { id?: string };
      try {
        localStorage.removeItem(draftStorageKey(jobId));
        const local = JSON.parse(localStorage.getItem("syncpedia_my_applications") || "[]") as unknown[];
        local.unshift({
          id: data.id || `${job.id}-${Date.now()}`,
          jobTitle: job.title,
          status: "New",
          createdAt: new Date().toISOString(),
        });
        localStorage.setItem("syncpedia_my_applications", JSON.stringify(local.slice(0, 50)));
      } catch {
        /* ignore */
      }
      setSubmitted(true);
      setStatus("");
    } catch {
      console.error("[Syncpedia] application");
      setStatus(SAFE);
    } finally {
      setBusy(false);
    }
  }

  const minJoin = useMemo(() => todayIsoDate(), []);

  if (session && !profileReady) {
    return (
      <StudentProfileGate
        session={session}
        onComplete={(p) => {
          setProfileReady(true);
          setDraft((d) => ({
            ...d,
            fullName: d.fullName || p.name || "",
            phone: d.phone || p.phone || "",
            college: d.college || p.college || "",
          }));
        }}
      />
    );
  }

  if (jobLoading || !job || !hydrated) {
    return (
      <div className="dash-page apply-page">
        <p className="apply-loading">Loading application…</p>
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="dash-page apply-page">
        <header className="apply-top">
          <Link className="brand" href="/students/dashboard">
            <Image src="/assets/brand/lockup-orange-dark.png" alt="Syncpedia" width={140} height={38} />
          </Link>
        </header>
        <main className="apply-success">
          <p className="script-label">Syncpedia careers</p>
          <h1>Application received</h1>
          <p>
            Thanks for applying to <strong>{job.title}</strong>. Syncpedia HR will review your details and
            contact you by email if you are shortlisted.
          </p>
          <div className="button-row">
            <Link className="button button-orange" href="/students/dashboard?panel=apps-panel">
              View my applications
            </Link>
            <Link className="button button-dark" href="/students/dashboard?panel=jobs-panel">
              Browse more jobs
            </Link>
          </div>
        </main>
      </div>
    );
  }

  const JobCard = (
    <>
      <p className="script-label">Syncpedia careers</p>
      <h1>{job.title}</h1>
      <div className="apply-chips">
        <span>{job.type}</span>
        <span>{job.openings} openings</span>
        <span>{job.pay}</span>
        <span>{job.duration}</span>
      </div>
      <p>{job.about}</p>
      <ul className="apply-highlights">
        {(job.highlights || []).map((h) => (
          <li key={h}>{h}</li>
        ))}
      </ul>
    </>
  );

  return (
    <div className="dash-page apply-page">
      {Host}
      <header className="apply-top">
        <Link className="brand" href="/students/dashboard">
          <Image src="/assets/brand/lockup-orange-dark.png" alt="Syncpedia" width={140} height={38} />
        </Link>
        <Link className="apply-back" href="/students/dashboard?panel=jobs-panel">
          ← Back to jobs
        </Link>
      </header>

      <main className="apply-shell">
        <aside className="apply-summary apply-summary--desktop">{JobCard}</aside>

        <details className="apply-summary apply-summary--mobile" open={jobOpen} onToggle={(e) => setJobOpen((e.target as HTMLDetailsElement).open)}>
          <summary>
            <span>{job.title}</span>
            <small>{jobOpen ? "Hide role" : "View role"}</small>
          </summary>
          <div className="apply-summary-body">{JobCard}</div>
        </details>

        <section className="apply-form-card">
          <div className="apply-steps" role="tablist" aria-label="Application steps">
            {[1, 2, 3].map((n) => {
              const clickable = n <= maxReached;
              return (
                <button
                  key={n}
                  type="button"
                  role="tab"
                  aria-selected={step === n}
                  className={`${step === n ? "is-active" : ""}${n < step ? " is-done" : ""}`}
                  disabled={!clickable}
                  onClick={() => goStep(n)}
                >
                  {n}
                </button>
              );
            })}
          </div>
          <h2>Pin-to-pin application</h2>
          <p className="apply-lead">Step {step} of 3 — your progress is saved on this device.</p>

          <input type="text" name="honeypot" defaultValue="" tabIndex={-1} autoComplete="off" className="hp-field" aria-hidden="true" />

          {step === 1 ? (
            <fieldset className="apply-step is-active">
              <legend>Personal details</legend>
              <div className="apply-grid">
                <label className={errors.fullName ? "has-error" : undefined}>
                  Full name
                  <input
                    value={draft.fullName}
                    onChange={(e) => setField("fullName", e.target.value)}
                    onBlur={() => setErrors((e) => ({ ...e, ...validateStep1(draft) }))}
                    maxLength={80}
                    autoComplete="name"
                  />
                  <FieldError message={errors.fullName} />
                </label>
                <label className={errors.phone ? "has-error" : undefined}>
                  Phone
                  <input
                    type="tel"
                    value={draft.phone}
                    onChange={(e) => setField("phone", e.target.value)}
                    onBlur={() => setErrors((e) => ({ ...e, ...validateStep1({ ...draft }) }))}
                    maxLength={15}
                    inputMode="numeric"
                    autoComplete="tel"
                    placeholder="10-digit mobile"
                  />
                  <FieldError message={errors.phone} />
                </label>
                <label className={errors.email ? "has-error" : undefined}>
                  Email
                  <input type="email" value={draft.email} readOnly maxLength={120} />
                  <FieldError message={errors.email} />
                </label>
                <label className={errors.city ? "has-error" : undefined}>
                  City / Location
                  <input
                    value={draft.city}
                    onChange={(e) => setField("city", e.target.value)}
                    maxLength={60}
                    placeholder="Hyderabad"
                    autoComplete="address-level2"
                  />
                  <FieldError message={errors.city} />
                </label>
                <label className={errors.dob ? "has-error" : undefined}>
                  Date of birth
                  <input type="date" value={draft.dob} onChange={(e) => setField("dob", e.target.value)} />
                  <FieldError message={errors.dob} />
                </label>
                <label>
                  Gender <span className="apply-optional">(optional)</span>
                  <select value={draft.gender} onChange={(e) => setField("gender", e.target.value)}>
                    <option value="">Prefer not to say</option>
                    {GENDERS.map((g) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <button type="button" className="button button-orange" onClick={() => continueFrom(1)}>
                Continue
              </button>
            </fieldset>
          ) : null}

          {step === 2 ? (
            <fieldset className="apply-step is-active">
              <legend>Education &amp; experience</legend>
              <div className="apply-grid">
                <label className={errors.qualification ? "has-error" : undefined}>
                  Highest qualification
                  <select value={draft.qualification} onChange={(e) => setField("qualification", e.target.value)}>
                    <option value="">Select</option>
                    {QUALIFICATIONS.map((q) => (
                      <option key={q} value={q}>
                        {q}
                      </option>
                    ))}
                  </select>
                  <FieldError message={errors.qualification} />
                </label>
                <label className={errors.college ? "has-error" : undefined}>
                  College / university <span className="apply-required">*</span>
                  <input
                    value={draft.college}
                    onChange={(e) => setField("college", e.target.value)}
                    maxLength={160}
                    minLength={2}
                    required
                    placeholder="Your college / university"
                    autoComplete="organization"
                    aria-required="true"
                  />
                  <FieldError message={errors.college} />
                </label>
                <label>
                  Field of study <span className="apply-optional">(optional)</span>
                  <input
                    value={draft.fieldOfStudy}
                    onChange={(e) => setField("fieldOfStudy", e.target.value)}
                    maxLength={120}
                    placeholder="e.g. BBA, Commerce"
                  />
                </label>
                <label className={errors.experienceLevel ? "has-error" : undefined}>
                  Total work experience
                  <select
                    value={draft.experienceLevel}
                    onChange={(e) => setField("experienceLevel", e.target.value)}
                  >
                    <option value="">Select</option>
                    {EXPERIENCE_LEVELS.map((x) => (
                      <option key={x} value={x}>
                        {x}
                      </option>
                    ))}
                  </select>
                  <FieldError message={errors.experienceLevel} />
                </label>
                <label className={errors.salesBd ? "has-error" : undefined}>
                  Relevant sales / BD experience?
                  <select value={draft.salesBd} onChange={(e) => setField("salesBd", e.target.value)}>
                    <option value="">Select</option>
                    <option value="yes">Yes</option>
                    <option value="no">No</option>
                  </select>
                  <FieldError message={errors.salesBd} />
                </label>
              </div>
              {draft.salesBd === "yes" ? (
                <label className={errors.salesBdNotes ? "has-error" : undefined}>
                  Briefly describe your experience
                  <textarea
                    rows={3}
                    maxLength={800}
                    value={draft.salesBdNotes}
                    onChange={(e) => setField("salesBdNotes", e.target.value)}
                  />
                  <FieldError message={errors.salesBdNotes} />
                </label>
              ) : null}
              <label className={errors.resumeName ? "has-error" : undefined}>
                Resume (PDF / DOC / DOCX, max 5 MB)
                {draft.resumeName ? (
                  <div className="apply-resume-row">
                    <span>{draft.resumeName}</span>
                    <button type="button" className="apply-resume-remove" onClick={() => void onResumeChange(null)}>
                      Remove
                    </button>
                  </div>
                ) : (
                  <input
                    type="file"
                    accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                    disabled={resumeBusy}
                    onChange={(e) => void onResumeChange(e.target.files?.[0] || null)}
                  />
                )}
                {resumeBusy ? <span className="apply-hint">Reading resume…</span> : null}
                <FieldError message={errors.resumeName} />
              </label>
              <label className={errors.portfolio ? "has-error" : undefined}>
                LinkedIn / portfolio URL <span className="apply-optional">(optional)</span>
                <input
                  type="url"
                  value={draft.portfolio}
                  onChange={(e) => setField("portfolio", e.target.value)}
                  maxLength={200}
                  placeholder="https://"
                />
                <FieldError message={errors.portfolio} />
              </label>
              <div className="button-row">
                <button type="button" className="button button-dark" onClick={() => goStep(1)}>
                  Back
                </button>
                <button type="button" className="button button-orange" onClick={() => continueFrom(2)}>
                  Continue
                </button>
              </div>
            </fieldset>
          ) : null}

          {step === 3 ? (
            <fieldset className="apply-step is-active">
              <legend>Role fit &amp; availability</legend>
              <label className={errors.motivation ? "has-error" : undefined}>
                Why do you want to work at Syncpedia?
                <textarea
                  rows={4}
                  maxLength={800}
                  value={draft.motivation}
                  onChange={(e) => setField("motivation", e.target.value)}
                />
                <FieldError message={errors.motivation} />
              </label>
              <label className={errors.officeOk ? "has-error" : undefined}>
                Are you comfortable with a full-time, in-office role?
                <select value={draft.officeOk} onChange={(e) => setField("officeOk", e.target.value)}>
                  <option value="">Select</option>
                  <option value="yes">Yes</option>
                  <option value="no">No</option>
                </select>
                <FieldError message={errors.officeOk} />
              </label>
              <div className="apply-grid">
                <label className={errors.joiningDate ? "has-error" : undefined}>
                  Preferred joining date
                  <input
                    type="date"
                    min={minJoin}
                    value={draft.joiningDate}
                    onChange={(e) => setField("joiningDate", e.target.value)}
                  />
                  <FieldError message={errors.joiningDate} />
                </label>
                <label className={errors.expectedPay ? "has-error" : undefined}>
                  Expected monthly pay (INR) <span className="apply-optional">(optional)</span>
                  <input
                    inputMode="numeric"
                    value={draft.expectedPay}
                    onChange={(e) => setField("expectedPay", e.target.value.replace(/\D/g, "").slice(0, 8))}
                    placeholder="If different from posted"
                  />
                  <FieldError message={errors.expectedPay} />
                </label>
              </div>
              <label className={errors.hearAbout ? "has-error" : undefined}>
                How did you hear about this role?
                <select value={draft.hearAbout} onChange={(e) => setField("hearAbout", e.target.value)}>
                  <option value="">Select</option>
                  {HEAR_ABOUT.map((h) => (
                    <option key={h} value={h}>
                      {h}
                    </option>
                  ))}
                </select>
                <FieldError message={errors.hearAbout} />
              </label>

              <div className="apply-review">
                <div className="apply-review-head">
                  <h3>Review</h3>
                </div>
                <div className="apply-review-block">
                  <div className="apply-review-title">
                    <strong>Personal details</strong>
                    <button type="button" className="apply-edit" onClick={() => goStep(1)}>
                      Edit
                    </button>
                  </div>
                  <dl>
                    <div>
                      <dt>Name</dt>
                      <dd>{draft.fullName || "—"}</dd>
                    </div>
                    <div>
                      <dt>Phone</dt>
                      <dd>{draft.phone || "—"}</dd>
                    </div>
                    <div>
                      <dt>Email</dt>
                      <dd>{draft.email || "—"}</dd>
                    </div>
                    <div>
                      <dt>City</dt>
                      <dd>{draft.city || "—"}</dd>
                    </div>
                    <div>
                      <dt>DOB</dt>
                      <dd>{draft.dob || "—"}</dd>
                    </div>
                    <div>
                      <dt>Gender</dt>
                      <dd>{draft.gender || "—"}</dd>
                    </div>
                  </dl>
                </div>
                <div className="apply-review-block">
                  <div className="apply-review-title">
                    <strong>Education &amp; experience</strong>
                    <button type="button" className="apply-edit" onClick={() => goStep(2)}>
                      Edit
                    </button>
                  </div>
                  <dl>
                    <div>
                      <dt>Qualification</dt>
                      <dd>{draft.qualification || "—"}</dd>
                    </div>
                    <div>
                      <dt>College</dt>
                      <dd>{draft.college || "—"}</dd>
                    </div>
                    <div>
                      <dt>Field</dt>
                      <dd>{draft.fieldOfStudy || "—"}</dd>
                    </div>
                    <div>
                      <dt>Experience</dt>
                      <dd>{draft.experienceLevel || "—"}</dd>
                    </div>
                    <div>
                      <dt>Sales / BD</dt>
                      <dd>
                        {draft.salesBd === "yes" ? `Yes — ${draft.salesBdNotes || ""}` : draft.salesBd === "no" ? "No" : "—"}
                      </dd>
                    </div>
                    <div>
                      <dt>Resume</dt>
                      <dd>{draft.resumeName || "—"}</dd>
                    </div>
                    <div>
                      <dt>Portfolio</dt>
                      <dd>{draft.portfolio || "—"}</dd>
                    </div>
                  </dl>
                </div>
              </div>

              <label className={`apply-check ${errors.consent ? "has-error" : ""}`}>
                <input
                  type="checkbox"
                  checked={draft.consent}
                  onChange={(e) => setField("consent", e.target.checked)}
                />
                <span>I confirm the details above are accurate</span>
              </label>
              <FieldError message={errors.consent} />

              <div className="button-row">
                <button type="button" className="button button-dark" onClick={() => goStep(2)} disabled={busy}>
                  Back
                </button>
                <button
                  type="button"
                  className="button button-orange"
                  disabled={busy || !draft.consent}
                  onClick={() => void onSubmit()}
                >
                  {busy ? "Submitting…" : "Submit application"}
                </button>
              </div>
            </fieldset>
          ) : null}

          {status ? (
            <p className={`apply-status${status === SAFE || status.startsWith("Please") ? " is-error" : ""}`} role="status">
              {status}
            </p>
          ) : null}
        </section>
      </main>
    </div>
  );
}
