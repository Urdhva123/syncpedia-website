import { Router } from "express";
import { rateLimiters } from "../middleware/rate-limit.js";
import { requireAdmin } from "../middleware/auth.js";
import { requireTurnstileForLeadTypes } from "../middleware/turnstile.js";
import { clean } from "../utils/clean.js";
import { CustomerSafeError } from "../utils/customer-safe-error.js";
import {
  createLead,
  incrementPageview,
  listLeads,
  newId,
  toCsv,
  updateLeadStatus,
} from "../repositories/prisma-store.js";
import { extractClientIp } from "../utils/client-ip.js";
import { isAuditLogType } from "../utils/audit-types.js";

export const leadsRoutes = Router();

const ALLOWED = [
  "signup",
  "login",
  "contact",
  "job_apply",
  "whatsapp",
  "call",
  "troy",
  "pageview",
  "newsletter",
  "course_enroll",
  "course_interest",
  "internship_apply",
  "mentor_apply",
  "partner_apply",
];

function asDetails(raw: unknown): Record<string, unknown> {
  return raw && typeof raw === "object" && !Array.isArray(raw)
    ? { ...(raw as Record<string, unknown>) }
    : {};
}

leadsRoutes.post(
  "/leads",
  (req, res, next) => {
    const type = String(req.body?.type || "").trim();
    const limiter = type === "pageview" ? rateLimiters.leadsPageview : rateLimiters.leads;
    return limiter(req, res, next);
  },
  requireTurnstileForLeadTypes(["contact", "job_apply", "newsletter", "mentor_apply", "course_interest", "partner_apply"]),
  async (req, res, next) => {
  try {
    const data = req.body || {};
    const type = clean(data.type, 40);
    if (!ALLOWED.includes(type)) throw new CustomerSafeError("Invalid lead type", 400);

    if (type === "pageview") {
      const page = clean(data.page || data.source || "/", 200) || "/";
      await incrementPageview(page);
      return res.status(201).json({ ok: true });
    }

    const details = asDetails(data.details);
    if (data.surface && !details.surface) details.surface = clean(String(data.surface), 20);
    if (data.hostname && !details.hostname) details.hostname = clean(String(data.hostname), 120);
    if (data.sourceUrl && !details.sourceUrl) details.sourceUrl = clean(String(data.sourceUrl), 500);
    details.clientIp = extractClientIp(req);

    const lead = {
      id: newId(),
      type,
      source: clean(data.source || data.page || "", 200),
      name: clean(data.name, 80),
      email: clean(data.email, 120).toLowerCase(),
      phone: clean(data.phone, 20),
      jobId: clean(data.jobId, 80),
      jobTitle: clean(data.jobTitle, 120),
      intent: clean(data.intent, 40),
      course: clean(data.course, 80),
      details,
      utm: data.utm || {},
      referrer: clean(data.referrer, 300),
      userAgent: clean(data.userAgent, 300),
      status:
        type === "mentor_apply" || type === "course_interest" || type === "partner_apply" ? "New" : undefined,
      createdAt: new Date().toISOString(),
    };
    await createLead(lead);

    // Meta Conversions API (server) — maps lead types to standard events
    try {
      const { META_EVENT_MAP, trackMetaCapi } = await import("../services/meta-capi.js");
      if (META_EVENT_MAP[type]) {
        trackMetaCapi({
          eventName: type,
          eventId: clean(String(data.eventId || details.eventId || lead.id), 100),
          eventSourceUrl: clean(
            String(
              data.eventSourceUrl ||
                details.pageUrl ||
                details.sourceUrl ||
                data.source ||
                "https://www.syncpedia.in",
            ),
            1000,
          ),
          clientUserAgent: lead.userAgent || clean(String(req.headers["user-agent"] || ""), 300),
          clientIp: String(details.clientIp || ""),
          email: lead.email,
          phone: lead.phone,
          fbp: clean(String(data.fbp || details.fbp || ""), 200),
          fbc: clean(String(data.fbc || details.fbc || ""), 200),
          customData: {
            content_name: lead.course || lead.jobTitle || type,
            content_category: type,
          },
        });
      }
    } catch (err) {
      console.error("[Syncpedia] lead meta-capi", err);
    }

    // Best-effort WhatsApp: student ack + admin alert (never block lead create)
    void (async () => {
      try {
        const { notifyCourseInterestWhatsApp, notifyEnrollCongratsWhatsApp } = await import(
          "../services/whatsapp-notify.js"
        );
        if (type === "course_interest" && lead.phone) {
          await notifyCourseInterestWhatsApp({
            mobile: lead.phone,
            name: lead.name,
            course: lead.course || String(details.courseTitle || details.page || "Syncpedia"),
          });
        }
        if ((type === "course_enroll" || type === "internship_apply") && lead.phone) {
          await notifyEnrollCongratsWhatsApp({
            mobile: lead.phone,
            name: lead.name,
            course: lead.course || lead.jobTitle || "Syncpedia",
          });
        }
      } catch (err) {
        console.error("[Syncpedia] lead WhatsApp notify", err);
      }
    })();

    res.status(201).json({ ok: true, id: lead.id });
  } catch (err) {
    next(err);
  }
  },
);

leadsRoutes.get("/admin/leads", requireAdmin, async (req, res, next) => {
  try {
    const type = String(req.query.type || "");
    const q = String(req.query.q || "");
    const bucket = String(req.query.bucket || ""); // "" | "crm" | "access"
    let leads = await listLeads({ type: type || undefined, q: q || undefined });
    if (bucket === "access") {
      leads = leads.filter((l) => isAuditLogType(l.type));
    } else if (bucket === "crm") {
      leads = leads.filter((l) => !isAuditLogType(l.type) && l.type !== "pageview");
    }
    res.json({ ok: true, leads });
  } catch (err) {
    next(err);
  }
});

leadsRoutes.patch("/admin/leads/:id", requireAdmin, async (req, res, next) => {
  try {
    const id = clean(req.params.id, 80);
    const status = clean(req.body?.status, 40);
    if (!id || !status) throw new CustomerSafeError("status required", 400);
    const surface = clean(req.body?.surface || "admin", 20) || "admin";
    const hostname = clean(req.body?.hostname || "admin.syncpedia.in", 120);
    const sourceUrl = clean(req.body?.sourceUrl || "https://admin.syncpedia.in/#leads", 500);
    const lead = await updateLeadStatus(id, status, (req as any).admin.email, {
      surface,
      hostname,
      sourceUrl,
    });
    if (!lead) throw new CustomerSafeError("Lead not found", 404);
    res.json({ ok: true, lead });
  } catch (err) {
    next(err);
  }
});

leadsRoutes.get("/admin/leads/export", requireAdmin, async (req, res, next) => {
  try {
    const type = String(req.query.type || "");
    const bucket = String(req.query.bucket || "");
    let leads = await listLeads({ type: type || undefined });
    const isMentors = type === "mentor_apply";
    const isAccess = bucket === "access" || isAuditLogType(type);
    if (isAccess) {
      leads = leads.filter((l) => isAuditLogType(l.type));
      if (type && isAuditLogType(type)) leads = leads.filter((l) => l.type === type);
    } else if (!isMentors) {
      leads = leads.filter((l) => !isAuditLogType(l.type) && l.type !== "pageview");
    }
    const csv = toCsv(
      leads.map((l) => {
        const details = (l.details && typeof l.details === "object" ? l.details : {}) as Record<
          string,
          unknown
        >;
        return {
          ...l,
          formId: String(details.formId || ""),
          fromPage: String(details.fromPage || ""),
          landingPage: String(details.landingPage || ""),
          surface: String(details.surface || ""),
          hostname: String(details.hostname || ""),
          sourceUrl: String(details.sourceUrl || ""),
          clientIp: String(details.clientIp || ""),
          utmText: l.utm && typeof l.utm === "object" ? JSON.stringify(l.utm) : "",
          domain: String(details.domain || ""),
          experienceYears: String(details.experienceYears || ""),
          companies: String(details.companies || details.company || ""),
          priorTeaching: String(details.priorTeaching || ""),
          topic: String(details.topic || ""),
          teachingMode: String(details.teachingMode || ""),
          followers: String(details.followers || ""),
          linkedin: String(details.linkedin || ""),
          twitter: String(details.twitter || ""),
          motivations: Array.isArray(details.motivations)
            ? details.motivations.join("; ")
            : String(details.motivations || ""),
          bio: String(details.bio || ""),
          reasons: Array.isArray(details.reasons)
            ? details.reasons.join("; ")
            : String(details.reasons || ""),
          event: String(details.event || ""),
        };
      }),
      isMentors
        ? [
            { label: "ID", key: "id" },
            { label: "Status", key: "status" },
            { label: "Name", key: "name" },
            { label: "Email", key: "email" },
            { label: "Phone", key: "phone" },
            { label: "Domain", key: "domain" },
            { label: "Experience", key: "experienceYears" },
            { label: "Companies", key: "companies" },
            { label: "Prior teaching", key: "priorTeaching" },
            { label: "Topic", key: "topic" },
            { label: "Teaching mode", key: "teachingMode" },
            { label: "Followers", key: "followers" },
            { label: "LinkedIn", key: "linkedin" },
            { label: "Twitter", key: "twitter" },
            { label: "Motivations", key: "motivations" },
            { label: "Bio", key: "bio" },
            { label: "IP", key: "clientIp" },
            { label: "Source", key: "source" },
            { label: "Source URL", key: "sourceUrl" },
            { label: "Created At", key: "createdAt" },
          ]
        : isAccess
          ? [
              { label: "ID", key: "id" },
              { label: "Event", key: "type" },
              { label: "Status", key: "status" },
              { label: "Surface", key: "surface" },
              { label: "Name", key: "name" },
              { label: "Email", key: "email" },
              { label: "IP", key: "clientIp" },
              { label: "Reasons", key: "reasons" },
              { label: "Detail event", key: "event" },
              { label: "Source", key: "source" },
              { label: "User-Agent", key: "userAgent" },
              { label: "Created At", key: "createdAt" },
            ]
          : [
            { label: "ID", key: "id" },
            { label: "Type", key: "type" },
            { label: "Surface", key: "surface" },
            { label: "Form ID", key: "formId" },
            { label: "IP", key: "clientIp" },
            { label: "Source", key: "source" },
            { label: "Source URL", key: "sourceUrl" },
            { label: "Hostname", key: "hostname" },
            { label: "From page", key: "fromPage" },
            { label: "Landing page", key: "landingPage" },
            { label: "Name", key: "name" },
            { label: "Email", key: "email" },
            { label: "Phone", key: "phone" },
            { label: "Job", key: "jobTitle" },
            { label: "Intent", key: "intent" },
            { label: "Course", key: "course" },
            { label: "Referrer", key: "referrer" },
            { label: "UTM", key: "utmText" },
            { label: "Created At", key: "createdAt" },
          ],
    );
    res.setHeader("Content-Type", "application/vnd.ms-excel; charset=utf-8");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="syncpedia-${isAccess ? "access-log" : isMentors ? "mentor-leads" : "leads"}${type && !isAccess ? "-" + type : ""}.csv"`,
    );
    res.setHeader("Access-Control-Expose-Headers", "Content-Disposition");
    res.send(csv);
  } catch (err) {
    next(err);
  }
});
