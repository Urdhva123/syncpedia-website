/**
 * Post leads from the community app to the website Apps API
 * so admin.syncpedia.in CRM shows surface=app + sourceUrl.
 */

export type AppLeadSurface = "app";

function apiBase(): string {
  const fromEnv =
    (typeof import.meta !== "undefined" && import.meta.env?.VITE_API_URL) ||
    "https://api.syncpedia.in";
  return String(fromEnv).replace(/\/$/, "");
}

export function buildAppLeadAttribution(formId: string, extra?: Record<string, unknown>) {
  let page = "/";
  let hostname = "app.syncpedia.in";
  let sourceUrl = "";
  let referrer = "";
  let userAgent = "";
  if (typeof window !== "undefined") {
    try {
      const url = new URL(window.location.href);
      page = url.pathname || "/";
      hostname = url.hostname || hostname;
      sourceUrl = url.href.slice(0, 500);
    } catch {
      /* ignore */
    }
    referrer = String(document.referrer || "").slice(0, 300);
    userAgent = String(navigator.userAgent || "").slice(0, 300);
  }
  const surface: AppLeadSurface = "app";
  const source = `${formId.split("-")[0] || "app"} · ${surface} · ${page}`.slice(0, 200);
  return {
    source,
    referrer,
    userAgent,
    utm: {} as Record<string, string>,
    details: {
      formId,
      page,
      landingPage: page,
      surface,
      hostname,
      sourceUrl: sourceUrl || `https://app.syncpedia.in${page}`,
      ...(extra || {}),
    },
  };
}

/** Fire-and-forget; never throws to UI. */
export async function trackAppLead(input: {
  type: string;
  formId: string;
  name?: string;
  email?: string;
  phone?: string;
  course?: string;
  jobTitle?: string;
  intent?: string;
  extra?: Record<string, unknown>;
}): Promise<void> {
  try {
    const attr = buildAppLeadAttribution(input.formId, input.extra);
    await fetch(`${apiBase()}/api/leads`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: input.type,
        name: input.name || "",
        email: input.email || "",
        phone: input.phone || "",
        course: input.course || "",
        jobTitle: input.jobTitle || "",
        intent: input.intent || "",
        source: attr.source,
        referrer: attr.referrer,
        userAgent: attr.userAgent,
        utm: attr.utm,
        details: attr.details,
      }),
    });
  } catch {
    console.error("[Syncpedia] app lead track");
  }
}
