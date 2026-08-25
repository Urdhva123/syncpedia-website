"use client";

import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { COURSES } from "@/data/courses";
import { apiPost } from "@/lib/api";
import { buildLeadAttribution } from "@/lib/lead-attribution";
import { useTurnstileToken } from "./useTurnstileToken";
import { newMetaEventId, readMetaCookies, trackMetaPixel } from "@/components/MetaPixel";

type Channel = "whatsapp" | "email";

export function ContactLeadForm() {
  const params = useSearchParams();
  const { Host, getToken, enabled } = useTurnstileToken();
  const [intent, setIntent] = useState(params.get("intent") === "sales" ? "sales" : "student");
  const [course, setCourse] = useState(params.get("course") || "");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);

  const fromPage = params.get("from") || "";
  const courseTitle = useMemo(() => {
    const found = COURSES.find((c) => c.slug === course);
    return found?.title || "";
  }, [course]);

  async function onSubmit(channel: Channel, form: HTMLFormElement) {
    if (!form.reportValidity()) return;
    setBusy(true);
    setStatus("");

    const data = new FormData(form);
    const formId = channel === "whatsapp" ? "contact-whatsapp" : "contact-email";
    const attr = buildLeadAttribution(formId, {
      page: "/contact",
      fromPage: fromPage || undefined,
      label: "contact",
      extra: {
        channel,
        intent: String(data.get("intent") || intent),
        courseSlug: course || undefined,
      },
    });

    const lead = {
      intent: String(data.get("intent") || intent),
      name: String(data.get("name") || "").trim(),
      phone: String(data.get("phone") || "").trim(),
      email: String(data.get("email") || "").trim(),
      course: courseTitle || String(data.get("course") || "").trim() || "Not selected",
      message: String(data.get("message") || "").trim(),
      source: attr.source,
    };

    let turnstileToken: string | null = null;
    if (enabled) {
      try {
        turnstileToken = await getToken("contact");
      } catch {
        console.error("[Syncpedia] turnstile contact");
        setStatus("Something went wrong. Please try again shortly.");
        setBusy(false);
        return;
      }
    }

    const eventId = newMetaEventId();
    const cookies = readMetaCookies();
    trackMetaPixel("Lead", { content_name: lead.course || "contact", status: true }, eventId);

    const result = await apiPost<{ ok?: boolean; id?: string }>("/api/leads", {
      type: "contact",
      name: lead.name,
      email: lead.email,
      phone: lead.phone,
      intent: lead.intent,
      course: lead.course,
      eventId,
      eventSourceUrl: typeof window !== "undefined" ? window.location.href : "https://www.syncpedia.in/contact",
      fbp: cookies.fbp,
      fbc: cookies.fbc,
      details: {
        ...attr.details,
        intent: lead.intent,
        name: lead.name,
        phone: lead.phone,
        email: lead.email,
        course: lead.course,
        message: lead.message,
        channel,
        eventId,
      },
      source: attr.source,
      referrer: attr.referrer,
      userAgent: attr.userAgent,
      utm: attr.utm,
      ...(turnstileToken ? { turnstileToken } : {}),
    });

    if (!result.ok) {
      setStatus(result.error);
      setBusy(false);
      return;
    }

    const typeLabel = lead.intent === "sales" ? "Direct Sales / Batch Deal" : "Student Enrollment";
    const body = [
      `New Syncpedia Lead (${typeLabel})`,
      `Name: ${lead.name}`,
      `Phone: ${lead.phone}`,
      `Email: ${lead.email}`,
      `Course: ${lead.course}`,
      `Message: ${lead.message || "-"}`,
      `Source: ${lead.source}`,
      `Form: ${formId}`,
      attr.fromPage ? `From page: ${attr.fromPage}` : "",
      attr.landingPage ? `Landing: ${attr.landingPage}` : "",
    ]
      .filter(Boolean)
      .join("\n");

    if (channel === "email") {
      const subject = encodeURIComponent(`[${typeLabel}] ${lead.name} · ${lead.course}`);
      window.location.href = `mailto:hr@syncpedia.in?subject=${subject}&body=${encodeURIComponent(body)}`;
    } else {
      window.open(`https://wa.me/919032452123?text=${encodeURIComponent(body)}`, "_blank", "noopener");
    }

    setStatus("Thanks - opening your message now. Our team will follow up.");
    form.reset();
    setIntent("student");
    setCourse("");
    setBusy(false);
  }

  return (
    <form
      className="contact-form reveal visible"
      id="lead-form"
      onSubmit={(e) => e.preventDefault()}
    >
      {Host}
      <p className="lead-form-kicker">Talk to admissions / sales</p>
      <h2 className="lead-form-title">Tell us how we can help</h2>
      {fromPage ? (
        <p className="lead-form-note">Coming from {fromPage}</p>
      ) : null}
      <div className="lead-type-row" role="radiogroup" aria-label="Lead type">
        <label className={`lead-type${intent === "student" ? " is-active" : ""}`}>
          <input
            type="radio"
            name="intent"
            value="student"
            checked={intent === "student"}
            onChange={() => setIntent("student")}
          />
          <span>Student Enrollment</span>
          <small>Join a course as a learner</small>
        </label>
        <label className={`lead-type${intent === "sales" ? " is-active" : ""}`}>
          <input
            type="radio"
            name="intent"
            value="sales"
            checked={intent === "sales"}
            onChange={() => setIntent("sales")}
          />
          <span>Direct Sales</span>
          <small>College / company / batch deal</small>
        </label>
      </div>
      <label>
        Full Name
        <input type="text" name="name" placeholder="Your full name" required />
      </label>
      <label>
        Phone Number
        <input type="tel" name="phone" placeholder="9032452123" required />
      </label>
      <label>
        Email Address
        <input type="email" name="email" placeholder="you@email.com" required />
      </label>
      <label>
        Course Interest
        <select name="course" value={course} onChange={(e) => setCourse(e.target.value)}>
          <option value="">Select a course (optional)</option>
          {COURSES.map((c) => (
            <option key={c.slug} value={c.slug}>
              {c.title}
            </option>
          ))}
        </select>
      </label>
      <label>
        Message
        <textarea name="message" rows={4} placeholder="Tell us your goal, batch size, or timeline...." />
      </label>
      <div className="lead-actions">
        <button
          className="button button-orange"
          type="button"
          disabled={busy}
          onClick={(e) => {
            const form = (e.target as HTMLElement).closest("form");
            if (form) void onSubmit("whatsapp", form);
          }}
        >
          Send on WhatsApp
        </button>
        <button
          className="button button-dark"
          type="button"
          disabled={busy}
          onClick={(e) => {
            const form = (e.target as HTMLElement).closest("form");
            if (form) void onSubmit("email", form);
          }}
        >
          Email the team
        </button>
      </div>
      <p className="lead-form-note">Leads go straight to Syncpedia admissions for follow-up.</p>
      {status ? <p role="status">{status}</p> : null}
    </form>
  );
}
