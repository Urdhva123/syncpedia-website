"use client";

import { useState } from "react";
import { apiPost } from "@/lib/api";
import { buildLeadAttribution } from "@/lib/lead-attribution";
import { useTurnstileToken } from "@/components/contact/useTurnstileToken";
import { newMetaEventId, readMetaCookies, trackMetaPixel } from "@/components/MetaPixel";

/**
 * Capture “I’m interested” leads on course / major detail pages.
 * Saves to CRM (type=course_interest) so admin can call immediately,
 * and triggers WhatsApp ack via the Apps API when configured.
 */
export function CourseInterestForm({
  page,
  courseSlug,
  courseTitle,
  formPrefix = "course-interest",
}: {
  page: string;
  courseSlug: string;
  courseTitle: string;
  formPrefix?: string;
}) {
  const { Host, getToken, enabled } = useTurnstileToken();
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [status, setStatus] = useState("");

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    if (!form.reportValidity()) return;
    setBusy(true);
    setStatus("");

    const data = new FormData(form);
    const name = String(data.get("name") || "").trim();
    const phone = String(data.get("phone") || "").trim();
    const email = String(data.get("email") || "").trim();

    const attr = buildLeadAttribution(`${formPrefix}-form`, {
      page,
      fromPage: page,
      label: "course_interest",
      extra: {
        courseSlug,
        courseTitle,
        urgent: true,
      },
    });

    let turnstileToken: string | null = null;
    if (enabled) {
      try {
        turnstileToken = await getToken("course_interest");
      } catch {
        console.error("[Syncpedia] turnstile course_interest");
        setStatus("Something went wrong. Please try again shortly.");
        setBusy(false);
        return;
      }
    }

    const eventId = newMetaEventId();
    const cookies = readMetaCookies();
    trackMetaPixel(
      "Lead",
      { content_name: courseTitle || courseSlug, content_category: "course" },
      eventId,
    );

    const result = await apiPost<{ ok?: boolean; id?: string }>("/api/leads", {
      type: "course_interest",
      name,
      phone,
      email,
      intent: "enroll",
      course: courseTitle || courseSlug,
      source: attr.source,
      referrer: attr.referrer,
      userAgent: attr.userAgent,
      utm: attr.utm,
      eventId,
      eventSourceUrl: typeof window !== "undefined" ? window.location.href : "https://www.syncpedia.in",
      fbp: cookies.fbp,
      fbc: cookies.fbc,
      details: {
        ...attr.details,
        courseSlug,
        courseTitle,
        urgent: true,
        eventId,
        message: `Interested in ${courseTitle || courseSlug} — please call.`,
      },
      ...(turnstileToken ? { turnstileToken } : {}),
    });

    setBusy(false);
    if (!result.ok) {
      setStatus(result.error);
      return;
    }

    setDone(true);
    setStatus("Thanks — our team will call you shortly.");
    form.reset();
  }

  if (done) {
    return (
      <div className="course-interest-form course-interest-done">
        <strong>We got your interest</strong>
        <p>Admissions will call you on WhatsApp / phone soon. Watch for a confirmation message.</p>
      </div>
    );
  }

  return (
    <form className="course-interest-form" onSubmit={onSubmit}>
      <div className="course-interest-head">
        <span className="course-interest-live">Call me</span>
        <strong>Interested? Leave your number</strong>
        <p>We save this in our CRM and call you immediately — plus a WhatsApp note if you’re registered.</p>
      </div>
      <label>
        <span>Full name</span>
        <input name="name" required autoComplete="name" placeholder="Your name" maxLength={80} />
      </label>
      <label>
        <span>WhatsApp / mobile</span>
        <input
          name="phone"
          type="tel"
          required
          autoComplete="tel"
          inputMode="tel"
          placeholder="10-digit mobile"
          pattern="[0-9+\-\s]{10,15}"
          maxLength={20}
        />
      </label>
      <label>
        <span>Email (optional)</span>
        <input name="email" type="email" autoComplete="email" placeholder="you@email.com" maxLength={120} />
      </label>
      {Host}
      <button className="button button-orange" type="submit" disabled={busy}>
        {busy ? "Sending…" : "I’m interested — call me"}
      </button>
      {status ? <p className="course-interest-status">{status}</p> : null}
    </form>
  );
}
