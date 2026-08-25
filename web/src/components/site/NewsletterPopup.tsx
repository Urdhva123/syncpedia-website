"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { usePathname } from "next/navigation";
import { GoogleSignInButton } from "@/components/auth/GoogleSignInButton";
import { useTurnstileToken } from "@/components/contact/useTurnstileToken";
import { apiPost } from "@/lib/api";
import { buildLeadAttribution } from "@/lib/lead-attribution";
import { newMetaEventId, readMetaCookies, trackMetaPixel } from "@/components/MetaPixel";
import { writeStudentSession, type StudentSession } from "@/lib/session";

const DONE_KEY = "syncpedia_newsletter_done_v1";
const DISMISS_KEY = "syncpedia_newsletter_dismiss_v1";
const SESSION_SHOWN_KEY = "syncpedia_newsletter_session_shown_v1";
const DISMISS_DAYS = 14;
const OPEN_DELAY_MS = 2500;
const SAFE = "Something went wrong. Please try again shortly.";

function normalizePhone(raw: string): string {
  const digits = String(raw || "").replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) return digits.slice(2);
  if (digits.length === 11 && digits.startsWith("0")) return digits.slice(1);
  return digits;
}

function alreadySubscribed(): boolean {
  try {
    return localStorage.getItem(DONE_KEY) === "1";
  } catch {
    return false;
  }
}

function recentlyDismissed(): boolean {
  try {
    const raw = localStorage.getItem(DISMISS_KEY);
    if (!raw) return false;
    const at = Number(raw);
    if (!Number.isFinite(at)) return true;
    return Date.now() - at < DISMISS_DAYS * 24 * 60 * 60 * 1000;
  } catch {
    return false;
  }
}

function shownThisSession(): boolean {
  try {
    return sessionStorage.getItem(SESSION_SHOWN_KEY) === "1";
  } catch {
    return false;
  }
}

function markShownThisSession() {
  try {
    sessionStorage.setItem(SESSION_SHOWN_KEY, "1");
  } catch {
    /* ignore */
  }
}

function markDismissed() {
  try {
    localStorage.setItem(DISMISS_KEY, String(Date.now()));
  } catch {
    /* ignore */
  }
}

function shouldSkipPopup(): boolean {
  return alreadySubscribed() || recentlyDismissed() || shownThisSession();
}

export function NewsletterPopup() {
  const pathname = usePathname();
  const { Host, getToken, enabled } = useTurnstileToken();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [googleLinked, setGoogleLinked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");

  const closePopup = useCallback(() => {
    markDismissed();
    markShownThisSession();
    setOpen(false);
  }, []);

  // Show once after the page finishes loading — not again on route changes.
  useEffect(() => {
    if (shouldSkipPopup()) return;

    let cancelled = false;
    let delayTimer = 0;

    const openOnce = () => {
      if (cancelled || shouldSkipPopup()) return;
      markShownThisSession();
      setOpen(true);
    };

    const schedule = () => {
      delayTimer = window.setTimeout(openOnce, OPEN_DELAY_MS);
    };

    if (document.readyState === "complete") {
      schedule();
    } else {
      window.addEventListener("load", schedule, { once: true });
    }

    return () => {
      cancelled = true;
      window.clearTimeout(delayTimer);
      window.removeEventListener("load", schedule);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const prevBody = document.body.style.overflow;
    const prevHtml = document.documentElement.style.overflow;
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";
    document.documentElement.classList.add("newsletter-open");
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closePopup();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevBody;
      document.documentElement.style.overflow = prevHtml;
      document.documentElement.classList.remove("newsletter-open");
      window.removeEventListener("keydown", onKey);
    };
  }, [open, closePopup]);

  const onGoogleSuccess = useCallback((data: Record<string, unknown>) => {
    const gName = String(data.name || "").trim();
    const gEmail = String(data.email || "").trim().toLowerCase();
    if (gName) setName(gName);
    if (gEmail) setEmail(gEmail);
    setGoogleLinked(true);
    setStatus("Google connected — add your mobile number to subscribe.");

    if (data.token && gEmail) {
      const session: StudentSession = {
        name: gName || gEmail.split("@")[0] || "Learner",
        email: gEmail,
        token: String(data.token),
        picture: String(data.picture || ""),
        studentId: String(data.studentId || ""),
        role: "student",
        provider: "google",
      };
      writeStudentSession(session);
    }
  }, []);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setStatus("");

    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();
    const cleanPhone = normalizePhone(phone);

    if (cleanName.length < 2) {
      setStatus("Please enter your full name.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setStatus("Please enter a valid email address.");
      return;
    }
    if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
      setStatus("Please enter a valid 10-digit mobile number.");
      return;
    }

    setBusy(true);
    let turnstileToken: string | null = null;
    if (enabled) {
      try {
        turnstileToken = await getToken("newsletter");
      } catch {
        console.error("[Syncpedia] turnstile newsletter");
        setStatus(SAFE);
        setBusy(false);
        return;
      }
    }

    const attr = buildLeadAttribution("newsletter-popup", {
      page: pathname || "/",
      label: "newsletter",
      extra: { googleLinked },
    });

    const eventId = newMetaEventId();
    const cookies = readMetaCookies();
    trackMetaPixel("Lead", { content_name: "newsletter", content_category: "subscribe" }, eventId);

    const result = await apiPost<{ ok?: boolean; id?: string }>("/api/leads", {
      type: "newsletter",
      name: cleanName,
      email: cleanEmail,
      phone: cleanPhone,
      source: attr.source,
      eventId,
      eventSourceUrl: typeof window !== "undefined" ? window.location.href : "https://www.syncpedia.in",
      fbp: cookies.fbp,
      fbc: cookies.fbc,
      details: {
        ...attr.details,
        googleLinked,
        eventId,
      },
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

    try {
      localStorage.setItem(DONE_KEY, "1");
      localStorage.removeItem(DISMISS_KEY);
    } catch {
      /* ignore */
    }
    markShownThisSession();
    setStatus("You’re subscribed — thanks for joining Syncpedia updates.");
    setBusy(false);
    window.setTimeout(() => setOpen(false), 1200);
  }

  if (!open) return null;

  return (
    <div className="newsletter-popup" role="dialog" aria-modal="true" aria-labelledby="newsletter-title">
      <button
        type="button"
        className="newsletter-popup-scrim"
        aria-label="Close newsletter"
        onClick={closePopup}
      />
      <div className="newsletter-popup-card">
        <button type="button" className="newsletter-popup-close" aria-label="Close" onClick={closePopup}>
          ×
        </button>
        <p className="script-label">Stay in the loop</p>
        <h2 id="newsletter-title">Syncpedia newsletter</h2>
        <p className="newsletter-popup-copy">
          Get course launches, career tips, and batch updates. Share your details — or continue with Gmail.
        </p>

        <div className="newsletter-google">
          <GoogleSignInButton
            configPath="/api/students/auth-config"
            authPath="/api/students/google"
            turnstileAction="newsletter_google"
            buttonWidth={280}
            statusClassName="newsletter-google-status"
            onSuccess={onGoogleSuccess}
          />
        </div>

        <div className="newsletter-divider" aria-hidden="true">
          <span>or fill manually</span>
        </div>

        <form className="newsletter-form" onSubmit={onSubmit}>
          {Host}
          <label>
            <span>Full name</span>
            <input
              name="name"
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your name"
              required
              disabled={busy}
            />
          </label>
          <label>
            <span>Mobile number</span>
            <input
              name="phone"
              type="tel"
              inputMode="numeric"
              autoComplete="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="10-digit mobile"
              required
              disabled={busy}
            />
          </label>
          <label>
            <span>Email</span>
            <input
              name="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@gmail.com"
              required
              disabled={busy || googleLinked}
            />
          </label>
          <button type="submit" className="button button-orange" disabled={busy}>
            {busy ? "Submitting…" : "Subscribe"}
          </button>
          {status ? (
            <p className="newsletter-status" role="status">
              {status}
            </p>
          ) : null}
        </form>
      </div>
    </div>
  );
}
