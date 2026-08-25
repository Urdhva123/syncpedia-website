import crypto from "node:crypto";
import { Router } from "express";
import { rateLimiters } from "../middleware/rate-limit.js";
import { requireAdmin, requireStudent } from "../middleware/auth.js";
import { requireTurnstile } from "../middleware/turnstile.js";
import { clean } from "../utils/clean.js";
import { CustomerSafeError } from "../utils/customer-safe-error.js";
import {
  createApplication,
  createLead,
  findRecentApplication,
  getApplicationById,
  listApplications,
  listApplicationsByEmail,
  newId,
  updateApplicationStatus,
} from "../repositories/prisma-store.js";
import { saveResumeFile } from "../repositories/student-profiles.js";
import { openField, sealField } from "../security/field-crypto.js";
import { sendResumeFile } from "../utils/resume-file.js";
import { extractClientIp } from "../utils/client-ip.js";

export const applicationsRoutes = Router();

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const URL_RE = /^https?:\/\/.+/i;
const ALLOWED_RESUME_MIME = new Set([
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
]);
const MAX_RESUME_BYTES = 5 * 1024 * 1024;

function normalizeIndianPhone(raw: string): string {
  const digits = String(raw || "").replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) return digits.slice(2);
  if (digits.length === 11 && digits.startsWith("0")) return digits.slice(1);
  return digits;
}

function isAdult(dob: string, minAge = 18): boolean {
  const birth = new Date(dob);
  if (Number.isNaN(birth.getTime())) return false;
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const m = today.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age -= 1;
  return age >= minAge;
}

function todayIsoDate(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function validateApplication(data: Record<string, unknown>): string | null {
  if (data.honeypot) return "Rejected";
  if (!clean(data.jobId, 80) || !clean(data.jobTitle, 120)) return "Job is required";
  if (!clean(data.fullName, 80)) return "Enter your full name";
  const phone = normalizeIndianPhone(String(data.phone || ""));
  if (!/^[6-9]\d{9}$/.test(phone)) return "Enter a valid 10-digit phone number";
  const email = clean(data.email, 120).toLowerCase();
  if (!EMAIL_RE.test(email)) return "Enter a valid email address";
  if (!clean(data.city, 60)) return "Enter your city / location";
  const dob = clean(data.dob, 20);
  if (!dob || !isAdult(dob)) return "You must be at least 18 years old for this role";
  if (!clean(data.qualification, 80)) return "Select your highest qualification";
  if (clean(data.college, 160).length < 2) return "Please enter your college name";
  if (!clean(data.experienceLevel, 40)) return "Select your work experience";
  const salesBd = data.salesBd === true || data.salesBd === "yes" || data.salesBd === "true";
  if (data.salesBd !== true && data.salesBd !== false && data.salesBd !== "yes" && data.salesBd !== "no") {
    return "Select sales / BD experience";
  }
  if (salesBd && clean(data.salesBdNotes, 800).length < 10) {
    return "Briefly describe your sales / BD experience";
  }
  if (!String(data.resumeBase64 || "").trim() && !clean(data.resumeName, 120)) {
    return "Please upload your resume";
  }
  const portfolio = clean(data.portfolio, 200);
  if (portfolio && !URL_RE.test(portfolio)) return "Enter a valid portfolio / LinkedIn URL";
  if (clean(data.motivation, 800).length < 30) return "Please write at least 30 characters about why Syncpedia";
  const officeOk = data.officeOk === true || data.officeOk === "yes" || data.officeOk === "true";
  if (data.officeOk !== true && data.officeOk !== false && data.officeOk !== "yes" && data.officeOk !== "no") {
    return "Please answer the office role question";
  }
  void officeOk;
  const joiningDate = clean(data.joiningDate, 20);
  if (!joiningDate || joiningDate < todayIsoDate()) return "Joining date must be today or later";
  const expectedPay = clean(data.expectedPay, 20);
  if (expectedPay && !/^\d{3,8}$/.test(expectedPay)) return "Expected pay must be a whole number";
  if (!clean(data.hearAbout, 80)) return "Tell us how you heard about this role";
  if (!data.consent) return "Consent required";
  return null;
}

applicationsRoutes.post("/applications", rateLimiters.applications, requireTurnstile, async (req, res, next) => {
  try {
    const data = req.body || {};
    const error = validateApplication(data);
    if (error) throw new CustomerSafeError(error, 400);

    const email = clean(data.email, 120).toLowerCase();
    const jobId = clean(data.jobId, 80);
    const duplicate = await findRecentApplication(email, jobId, 24 * 60 * 60 * 1000);
    if (duplicate) {
      throw new CustomerSafeError("You already applied for this role today.", 409);
    }

    const id = crypto.randomBytes(12).toString("hex");
    const phone = normalizeIndianPhone(String(data.phone || ""));
    const salesBd = data.salesBd === true || data.salesBd === "yes" || data.salesBd === "true";
    const officeOk = data.officeOk === true || data.officeOk === "yes" || data.officeOk === "true";

    let resumePath = "";
    let resumeName = "";
    const resumeBase64 = String(data.resumeBase64 || "").trim();
    if (resumeBase64) {
      const resumeMime = clean(data.resumeMime, 120).toLowerCase();
      if (!ALLOWED_RESUME_MIME.has(resumeMime)) {
        throw new CustomerSafeError("Upload a PDF or Word resume only.", 400);
      }
      const raw = resumeBase64.includes(",") ? resumeBase64.split(",").pop() || "" : resumeBase64;
      let buffer: Buffer;
      try {
        buffer = Buffer.from(raw, "base64");
      } catch {
        throw new CustomerSafeError("Resume upload failed. Please try again.", 400);
      }
      if (!buffer.length || buffer.length > MAX_RESUME_BYTES) {
        throw new CustomerSafeError("Resume must be under 5 MB.", 400);
      }
      const saved = saveResumeFile(`app-${id}`, clean(data.resumeName, 120) || "resume.pdf", buffer);
      resumePath = saved.resumePath;
      resumeName = saved.resumeName;
    } else {
      throw new CustomerSafeError("Please upload your resume.", 400);
    }

    const now = new Date().toISOString();
    const ip = extractClientIp(req);
    const record = {
      id,
      jobId,
      jobTitle: clean(data.jobTitle, 120),
      fullName: clean(data.fullName, 80),
      phone: sealField(phone),
      email,
      city: clean(data.city, 60),
      dob: sealField(clean(data.dob, 20)),
      gender: clean(data.gender, 40),
      qualification: clean(data.qualification, 80),
      college: clean(data.college, 160),
      year: "",
      availableFrom: "",
      durationPref: "",
      workMode: "",
      motivation: clean(data.motivation, 800),
      experience: clean(data.experienceLevel, 40),
      portfolio: clean(data.portfolio, 200),
      emergency: "",
      relocate: false,
      consent: true,
      fieldOfStudy: clean(data.fieldOfStudy, 120),
      experienceLevel: clean(data.experienceLevel, 40),
      salesBd,
      salesBdNotes: salesBd ? clean(data.salesBdNotes, 800) : "",
      resumePath,
      resumeName,
      officeOk,
      joiningDate: clean(data.joiningDate, 20),
      expectedPay: clean(data.expectedPay, 20),
      hearAbout: clean(data.hearAbout, 80),
      status: "New",
      createdAt: now,
      submittedAt: now,
      ipHash: crypto.createHash("sha256").update(ip).digest("hex").slice(0, 16),
    };

    await createApplication(record);
    const attribution =
      data.attribution && typeof data.attribution === "object" ? data.attribution : {};
    await createLead({
      id: newId(),
      type: "job_apply",
      source: clean(data.sourcePage || "/students/job-apply", 200),
      name: record.fullName,
      email: record.email,
      phone,
      jobId: record.jobId,
      jobTitle: record.jobTitle,
      details: {
        ...record,
        phone: phone,
        dob: clean(data.dob, 20),
        resumePath: undefined,
        ...attribution,
        formId: (attribution as { formId?: string }).formId || "job-apply",
        clientIp: ip,
      },
      utm: data.utm && typeof data.utm === "object" ? data.utm : {},
      referrer: clean(data.referrer, 300),
      userAgent: clean(data.userAgent, 300),
      createdAt: record.createdAt,
    });

    try {
      const { trackMetaCapi } = await import("../services/meta-capi.js");
      trackMetaCapi({
        eventName: "job_apply",
        eventId: clean(data.eventId || record.id, 100),
        eventSourceUrl: clean(
          data.eventSourceUrl || data.sourcePage || "https://www.syncpedia.in/students",
          1000,
        ),
        clientUserAgent: clean(data.userAgent || req.headers["user-agent"], 300),
        clientIp: ip,
        email: record.email,
        phone,
        fbp: clean(data.fbp, 200),
        fbc: clean(data.fbc, 200),
        customData: {
          content_name: record.jobTitle,
          content_ids: [record.jobId],
          content_category: "job",
        },
      });
    } catch (err) {
      console.error("[Syncpedia] application meta-capi", err);
    }

    res.status(201).json({ ok: true, id: record.id, status: record.status });
  } catch (err) {
    next(err);
  }
});

applicationsRoutes.get("/students/applications", requireStudent, async (req, res, next) => {
  try {
    const email = String((req as any).student.email || "").toLowerCase();
    const rows = await listApplicationsByEmail(email);
    res.json({
      ok: true,
      applications: rows.map((a) => ({
        id: a.id,
        jobId: a.jobId,
        jobTitle: a.jobTitle,
        status: a.status || "New",
        createdAt: a.createdAt,
        updatedAt: a.updatedAt || null,
        resumeName: a.resumeName || "",
      })),
    });
  } catch (err) {
    next(err);
  }
});

applicationsRoutes.get("/admin/applications", requireAdmin, async (_req, res, next) => {
  try {
    const rows = await listApplications();
    res.json({
      ok: true,
      applications: rows.map((a) => ({
        ...a,
        phone: openField(String(a.phone || "")),
        dob: openField(String(a.dob || "")),
        emergency: openField(String(a.emergency || "")),
        resumePath: undefined,
      })),
    });
  } catch (err) {
    next(err);
  }
});

applicationsRoutes.patch("/admin/applications/:id", requireAdmin, async (req, res, next) => {
  try {
    const id = String(req.params.id);
    const status = clean(req.body?.status, 40);
    if (!status) throw new CustomerSafeError("status required", 400);
    const surface = clean(req.body?.surface || "admin", 20) || "admin";
    const hostname = clean(req.body?.hostname || "admin.syncpedia.in", 120);
    const sourceUrl = clean(
      req.body?.sourceUrl || "https://admin.syncpedia.in/#leads",
      500,
    );
    const application = await updateApplicationStatus(id, status, (req as any).admin.email, {
      surface,
      hostname,
      sourceUrl,
    });
    if (!application) throw new CustomerSafeError("Not found", 404);
    res.json({ ok: true, application });
  } catch (err) {
    next(err);
  }
});

applicationsRoutes.get("/admin/applications/:id/resume", requireAdmin, async (req, res, next) => {
  try {
    const application = await getApplicationById(String(req.params.id || ""));
    if (!application?.resumePath) throw new CustomerSafeError("Resume not found.", 404);
    sendResumeFile(res, application.resumePath, application.resumeName || "resume.pdf");
  } catch (err) {
    next(err);
  }
});
