import { createLead, listLeads, newId } from "../repositories/prisma-store.js";

type MirrorInput = {
  type: "cybersync_register" | "cybersync_partner";
  ref: string;
  name: string;
  email: string;
  phone: string;
  course?: string;
  jobTitle?: string;
  source: string;
  sourceUrl: string;
  createdAt?: string;
  extra?: Record<string, unknown>;
};

function detailsOf(lead: { details?: unknown }): Record<string, unknown> {
  return lead.details && typeof lead.details === "object" && !Array.isArray(lead.details)
    ? (lead.details as Record<string, unknown>)
    : {};
}

/** Create CRM lead once per cybersync ref (student id / college-request id). */
export async function mirrorCyberLead(input: MirrorInput): Promise<{ created: boolean; id?: string }> {
  const type = input.type;
  const ref = String(input.ref || "").trim();
  if (!ref) return { created: false };

  try {
    const existing = await listLeads({ type });
    const hit = existing.find((l) => String(detailsOf(l).cybersyncRef || "") === ref);
    if (hit) return { created: false, id: hit.id };

    const lead = {
      id: newId(),
      type,
      source: input.source,
      name: input.name || "",
      email: (input.email || "").toLowerCase(),
      phone: input.phone || "",
      jobId: "",
      jobTitle: input.jobTitle || "",
      intent: type === "cybersync_register" ? "exam" : "partner",
      course: input.course || "CyberSync",
      details: {
        surface: "cyber",
        hostname: "cyber.syncpedia.in",
        sourceUrl: input.sourceUrl,
        fromPage: type === "cybersync_register" ? "/apply" : "/colleges/partner",
        formId: type,
        cybersyncRef: ref,
        ...(input.extra || {}),
      },
      utm: {},
      referrer: "https://cyber.syncpedia.in/",
      userAgent: "",
      status: "New",
      createdAt: input.createdAt || new Date().toISOString(),
    };
    await createLead(lead);
    return { created: true, id: lead.id };
  } catch (err) {
    console.error("[Syncpedia] cybersync lead mirror failed", err);
    return { created: false };
  }
}

export async function backfillCyberLeads(payload: {
  students: Array<{
    id: string;
    name: string;
    email: string;
    phone: string;
    collegeName?: string;
    degree?: string;
    branch?: string;
    year?: string;
    createdAt?: string;
  }>;
  requests: Array<{
    id: string;
    collegeName: string;
    contactName: string;
    officialEmail: string;
    phone: string;
    city?: string;
    state?: string;
    createdAt?: string;
  }>;
}) {
  let created = 0;
  for (const s of payload.students) {
    const r = await mirrorCyberLead({
      type: "cybersync_register",
      ref: s.id,
      name: s.name,
      email: s.email,
      phone: s.phone,
      course: "CyberSync exam",
      jobTitle: s.collegeName || "",
      source: "cyber · register",
      sourceUrl: "https://cyber.syncpedia.in/apply",
      createdAt: s.createdAt,
      extra: {
        collegeName: s.collegeName || "",
        degree: s.degree || "",
        branch: s.branch || "",
        year: s.year || "",
      },
    });
    if (r.created) created += 1;
  }
  for (const req of payload.requests) {
    const r = await mirrorCyberLead({
      type: "cybersync_partner",
      ref: req.id,
      name: req.contactName || req.collegeName,
      email: req.officialEmail,
      phone: req.phone,
      course: "CyberSync college partner",
      jobTitle: req.collegeName,
      source: "cyber · college partner",
      sourceUrl: "https://cyber.syncpedia.in/colleges/partner",
      createdAt: req.createdAt,
      extra: {
        collegeName: req.collegeName,
        city: req.city || "",
        state: req.state || "",
      },
    });
    if (r.created) created += 1;
  }
  return { created, students: payload.students.length, requests: payload.requests.length };
}
