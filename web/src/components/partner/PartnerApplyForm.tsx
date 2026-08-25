"use client";

import { useState, type FormEvent } from "react";
import { apiPost } from "@/lib/api";
import { buildLeadAttribution } from "@/lib/lead-attribution";
import { useTurnstileToken } from "@/components/contact/useTurnstileToken";
import { newMetaEventId, readMetaCookies, trackMetaPixel } from "@/components/MetaPixel";

const ROLES = [
  "Principal / Director",
  "Training & Placement Officer (TPO)",
  "Dean / HOD",
  "Faculty / Professor",
  "College Coordinator",
  "Admin / Management",
  "Other",
] as const;

const ORG_TYPES = [
  "Engineering college",
  "University",
  "Polytechnic",
  "Other educational institution",
] as const;

function normalizePhone(raw: string): string {
  const digits = String(raw || "").replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) return digits.slice(2);
  if (digits.length === 11 && digits.startsWith("0")) return digits.slice(1);
  return digits;
}

export function PartnerApplyForm() {
  const { Host, getToken, enabled } = useTurnstileToken();
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    if (!form.reportValidity()) return;

    setBusy(true);
    setStatus("");

    const data = new FormData(form);
    const name = String(data.get("name") || "").trim();
    const email = String(data.get("email") || "").trim().toLowerCase();
    const phone = normalizePhone(String(data.get("phone") || ""));
    const organization = String(data.get("organization") || "").trim();
    const orgType = String(data.get("orgType") || "").trim();
    const profession = String(data.get("profession") || "").trim();
    const department = String(data.get("department") || "").trim();
    const city = String(data.get("city") || "").trim();
    const state = String(data.get("state") || "").trim();
    const experience = String(data.get("experience") || "").trim();
    const website = String(data.get("website") || "").trim();
    const linkedin = String(data.get("linkedin") || "").trim();
    const studentStrength = String(data.get("studentStrength") || "").trim();
    const message = String(data.get("message") || "").trim();

    if (phone.length < 10) {
      setStatus("Please enter a valid 10-digit mobile number.");
      setBusy(false);
      return;
    }

    const attr = buildLeadAttribution("partner-faculty-apply", {
      page: "/partner/apply",
      label: "partner_apply",
      extra: { organization, profession, orgType },
    });

    let turnstileToken: string | null = null;
    if (enabled) {
      try {
        turnstileToken = await getToken("partner_apply");
      } catch {
        console.error("[Syncpedia] turnstile partner_apply");
        setStatus("Something went wrong. Please try again shortly.");
        setBusy(false);
        return;
      }
    }

    const eventId = newMetaEventId();
    const cookies = readMetaCookies();
    trackMetaPixel(
      "SubmitApplication",
      { content_name: organization || "partner", content_category: "partner_apply" },
      eventId,
    );

    const result = await apiPost<{ ok?: boolean; id?: string }>("/api/leads", {
      type: "partner_apply",
      name,
      email,
      phone,
      intent: "partnership",
      course: "AI Cybersecurity Research Partnership",
      source: attr.source,
      referrer: attr.referrer,
      userAgent: attr.userAgent,
      utm: attr.utm,
      eventId,
      eventSourceUrl:
        typeof window !== "undefined" ? window.location.href : "https://partner.syncpedia.in/apply",
      fbp: cookies.fbp,
      fbc: cookies.fbc,
      details: {
        ...attr.details,
        organization,
        orgType,
        profession,
        department,
        city,
        state,
        experience,
        website,
        linkedin,
        studentStrength,
        message,
        company: organization,
        eventId,
      },
      ...(turnstileToken ? { turnstileToken } : {}),
    });

    if (!result.ok) {
      setStatus(result.error);
      setBusy(false);
      return;
    }

    setDone(true);
    setBusy(false);
    form.reset();
  }

  if (done) {
    return (
      <div className="p-apply-done" role="status">
        <p className="p-kicker">Application received</p>
        <h2 className="p-h2">Thank you. We&apos;ll reach out soon</h2>
        <p className="p-lead">
          Our partnerships team has your details. Expect a follow-up about the campus visit,
          scholarships, and program roadmap.
        </p>
        <a className="p-btn p-btn--green" href="/">
          Back to partnership page
        </a>
      </div>
    );
  }

  return (
    <form className="p-apply-form" onSubmit={onSubmit} noValidate>
      <div className="p-apply-grid">
        <label className="p-apply-field">
          <span>Full name *</span>
          <input name="name" type="text" required autoComplete="name" placeholder="Your full name" />
        </label>
        <label className="p-apply-field">
          <span>Work email *</span>
          <input
            name="email"
            type="email"
            required
            autoComplete="email"
            placeholder="you@college.edu"
          />
        </label>
        <label className="p-apply-field">
          <span>Mobile number *</span>
          <input
            name="phone"
            type="tel"
            required
            inputMode="numeric"
            autoComplete="tel"
            placeholder="10-digit mobile"
          />
        </label>
        <label className="p-apply-field">
          <span>Profession / designation *</span>
          <select name="profession" required defaultValue="">
            <option value="" disabled>
              Select your role
            </option>
            {ROLES.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </label>
        <label className="p-apply-field p-apply-field--wide">
          <span>College / organization *</span>
          <input
            name="organization"
            type="text"
            required
            autoComplete="organization"
            placeholder="Official college or institution name"
          />
        </label>
        <label className="p-apply-field">
          <span>Organization type *</span>
          <select name="orgType" required defaultValue="">
            <option value="" disabled>
              Select type
            </option>
            {ORG_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </label>
        <label className="p-apply-field">
          <span>Department</span>
          <input name="department" type="text" placeholder="CSE / IT / ECE / Placement cell" />
        </label>
        <label className="p-apply-field">
          <span>City *</span>
          <input name="city" type="text" required autoComplete="address-level2" placeholder="City" />
        </label>
        <label className="p-apply-field">
          <span>State *</span>
          <input name="state" type="text" required autoComplete="address-level1" placeholder="State" />
        </label>
        <label className="p-apply-field">
          <span>Years in current role</span>
          <input name="experience" type="text" placeholder="e.g. 5 years" />
        </label>
        <label className="p-apply-field">
          <span>College website</span>
          <input name="website" type="url" placeholder="https://" />
        </label>
        <label className="p-apply-field">
          <span>LinkedIn profile</span>
          <input name="linkedin" type="url" placeholder="https://linkedin.com/in/…" />
        </label>
        <label className="p-apply-field">
          <span>Approx. students to nominate</span>
          <input name="studentStrength" type="text" placeholder="e.g. 60–120" />
        </label>
        <label className="p-apply-field p-apply-field--wide">
          <span>Anything else about your organization or goals?</span>
          <textarea
            name="message"
            rows={4}
            placeholder="Campus goals, preferred visit window, existing programs, questions…"
          />
        </label>
      </div>

      {Host}

      {status ? (
        <p className="p-apply-status" role="alert">
          {status}
        </p>
      ) : null}

      <button className="p-btn p-btn--green" type="submit" disabled={busy}>
        {busy ? "Submitting…" : "Submit application"}
      </button>
    </form>
  );
}
