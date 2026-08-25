/** Capture where a lead came from (page, form, UTMs, landing, surface). */

const LANDING_KEY = "syncpedia_landing_v1";
const UTM_KEY = "syncpedia_utm_v1";

const UTM_KEYS = [
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_term",
  "utm_content",
  "gclid",
  "fbclid",
] as const;

export type LeadUtm = Partial<Record<(typeof UTM_KEYS)[number], string>>;

export type LeadSurface = "website" | "app" | "students" | "admin";

export type LeadAttribution = {
  formId: string;
  page: string;
  fromPage: string;
  landingPage: string;
  /** Short label stored on Lead.source — shows in admin inbox */
  source: string;
  referrer: string;
  userAgent: string;
  utm: LeadUtm;
  surface: LeadSurface;
  hostname: string;
  sourceUrl: string;
  details: Record<string, unknown>;
};

function safePath(raw: string): string {
  const s = String(raw || "").trim();
  if (!s) return "";
  try {
    if (s.startsWith("http")) {
      const u = new URL(s);
      return `${u.pathname}${u.search}`.slice(0, 200) || "/";
    }
  } catch {
    /* ignore */
  }
  return s.startsWith("/") ? s.slice(0, 200) : `/${s}`.slice(0, 200);
}

function readUtmFromUrl(url: URL): LeadUtm {
  const out: LeadUtm = {};
  for (const key of UTM_KEYS) {
    const v = url.searchParams.get(key);
    if (v) out[key] = v.slice(0, 120);
  }
  return out;
}

/** Infer product surface from hostname. */
export function surfaceFromHostname(hostname?: string | null): LeadSurface {
  const h = String(hostname || "")
    .split(":")[0]
    .toLowerCase();
  if (h.startsWith("admin.")) return "admin";
  if (h.startsWith("students.")) return "students";
  if (h.startsWith("app.")) return "app";
  return "website";
}

/** Call once on marketing pages so first landing + UTMs stick for later forms. */
export function rememberVisitAttribution(): void {
  if (typeof window === "undefined") return;
  try {
    const url = new URL(window.location.href);
    const path = `${url.pathname}${url.search}` || "/";
    if (!sessionStorage.getItem(LANDING_KEY)) {
      sessionStorage.setItem(LANDING_KEY, path.slice(0, 200));
    }
    const utm = readUtmFromUrl(url);
    if (Object.keys(utm).length) {
      sessionStorage.setItem(UTM_KEY, JSON.stringify(utm));
    }
  } catch {
    /* ignore */
  }
}

function storedLanding(): string {
  try {
    return sessionStorage.getItem(LANDING_KEY) || "";
  } catch {
    return "";
  }
}

function storedUtm(): LeadUtm {
  try {
    const raw = sessionStorage.getItem(UTM_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as LeadUtm;
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function referrerPath(): string {
  if (typeof document === "undefined") return "";
  return safePath(document.referrer);
}

/**
 * Build attribution for a form / CTA submit.
 * `formId` examples: contact-whatsapp, newsletter-popup, course-detail-whatsapp
 */
export function buildLeadAttribution(
  formId: string,
  opts?: {
    /** Current page override (e.g. usePathname) */
    page?: string;
    /** Origin page from ?from= or CTA context */
    fromPage?: string;
    /** Label prefix before the path, e.g. "contact", "newsletter" */
    label?: string;
    /** Override surface (e.g. force "app" from community client) */
    surface?: LeadSurface;
    hostname?: string;
    sourceUrl?: string;
    extra?: Record<string, unknown>;
  },
): LeadAttribution {
  rememberVisitAttribution();

  let page = opts?.page || "/";
  let fromQuery = "";
  let liveUtm: LeadUtm = {};
  let hostname = opts?.hostname || "";
  let sourceUrl = opts?.sourceUrl || "";

  if (typeof window !== "undefined") {
    try {
      const url = new URL(window.location.href);
      page = opts?.page || url.pathname || "/";
      fromQuery = safePath(url.searchParams.get("from") || "");
      liveUtm = readUtmFromUrl(url);
      hostname = hostname || url.hostname;
      sourceUrl = sourceUrl || url.href.slice(0, 500);
    } catch {
      /* ignore */
    }
  }

  const fromPage = safePath(opts?.fromPage || fromQuery || "") || "";
  const landingPage = safePath(storedLanding()) || page;
  const utm = { ...storedUtm(), ...liveUtm };
  const referrer = typeof document !== "undefined" ? String(document.referrer || "").slice(0, 300) : "";
  const userAgent =
    typeof navigator !== "undefined" ? String(navigator.userAgent || "").slice(0, 300) : "";

  const surface = opts?.surface || surfaceFromHostname(hostname);
  const label = (opts?.label || formId.split("-")[0] || "lead").slice(0, 40);
  const originHint = fromPage || (page !== "/" ? page : landingPage);
  const sourceParts = [label.toLowerCase() === surface ? "" : label, surface, originHint || page].filter(
    (p) => String(p || "").trim(),
  );
  const source = Array.from(new Set(sourceParts.map((p) => String(p).trim()))).join(" · ").slice(0, 200);

  const details: Record<string, unknown> = {
    formId,
    page,
    fromPage: fromPage || undefined,
    landingPage,
    referrerPath: referrerPath() || undefined,
    surface,
    hostname: hostname || undefined,
    sourceUrl: sourceUrl || undefined,
    ...(opts?.extra || {}),
  };

  return {
    formId,
    page,
    fromPage,
    landingPage,
    source,
    referrer,
    userAgent,
    utm,
    surface,
    hostname,
    sourceUrl,
    details,
  };
}

/** Fire-and-forget lead ping (WhatsApp / call CTAs). Never throws to UI. */
export async function trackLeadClick(
  type: "whatsapp" | "call",
  formId: string,
  opts?: {
    page?: string;
    fromPage?: string;
    course?: string;
    name?: string;
    extra?: Record<string, unknown>;
  },
): Promise<void> {
  try {
    const { apiPost } = await import("@/lib/api");
    const attr = buildLeadAttribution(formId, {
      page: opts?.page,
      fromPage: opts?.fromPage,
      label: type,
      extra: opts?.extra,
    });
    await apiPost("/api/leads", {
      type,
      name: opts?.name || "",
      email: "",
      phone: "",
      course: opts?.course || "",
      source: attr.source,
      referrer: attr.referrer,
      userAgent: attr.userAgent,
      utm: attr.utm,
      details: attr.details,
    });
  } catch {
    console.error("[Syncpedia] lead click track");
  }
}
