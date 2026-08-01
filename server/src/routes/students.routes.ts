import { Router } from "express";
import { requireAdmin, requireStudent } from "../middleware/auth.js";
import { rateLimiters } from "../middleware/rate-limit.js";
import { newId } from "../repositories/prisma-store.js";
import {
  getStudentProfile,
  getStudentProfileById,
  listStudentProfiles,
  publicStudentProfile,
  saveResumeFile,
  upsertStudentProfile,
} from "../repositories/student-profiles.js";
import { clean } from "../utils/clean.js";
import { CustomerSafeError } from "../utils/customer-safe-error.js";
import { inferResumeMime, sendResumeFile } from "../utils/resume-file.js";

export const studentsRoutes = Router();

const ALLOWED_RESUME_MIME = new Set([
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
]);

function normalizePhone(raw: string): string {
  const digits = String(raw || "").replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) return digits.slice(2);
  if (digits.length === 11 && digits.startsWith("0")) return digits.slice(1);
  return digits;
}

function validateProfileFields(body: any) {
  const name = clean(body?.name, 120);
  const phone = normalizePhone(clean(body?.phone, 20));
  const college = clean(body?.college, 160);
  const passoutYear = clean(body?.passoutYear, 4);
  const degree = clean(body?.degree, 120);

  if (name.length < 2) throw new CustomerSafeError("Please enter your full name.", 400);
  if (!/^[6-9]\d{9}$/.test(phone)) {
    throw new CustomerSafeError("Please enter a valid 10-digit mobile number.", 400);
  }
  if (college.length < 2) throw new CustomerSafeError("Please enter your college name.", 400);
  const yearNum = Number(passoutYear);
  if (!/^\d{4}$/.test(passoutYear) || yearNum < 2000 || yearNum > 2035) {
    throw new CustomerSafeError("Please enter a valid pass-out year.", 400);
  }
  if (degree.length < 2) throw new CustomerSafeError("Please enter your degree.", 400);

  return { name, phone, college, passoutYear, degree };
}

studentsRoutes.get("/students/profile", requireStudent, async (req, res, next) => {
  try {
    const email = String((req as any).student.email);
    const profile = await getStudentProfile(email);
    res.json({
      ok: true,
      complete: Boolean(profile?.complete),
      profile: publicStudentProfile(profile),
    });
  } catch (err) {
    next(err);
  }
});

studentsRoutes.post(
  "/students/profile",
  rateLimiters.studentProfile,
  requireStudent,
  async (req, res, next) => {
    try {
      const email = String((req as any).student.email);
      const fields = validateProfileFields(req.body);
      const picture = clean(req.body?.picture, 500);
      const existing = await getStudentProfile(email);

      let resumePath = existing?.resumePath || "";
      let resumeName = existing?.resumeName || "";

      const resumeBase64 = String(req.body?.resumeBase64 || "").trim();
      const resumeFileName = clean(req.body?.resumeName, 120);
      const resumeMime = inferResumeMime(resumeFileName, clean(req.body?.resumeMime, 120));

      if (resumeBase64) {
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
        if (!buffer.length || buffer.length > 5 * 1024 * 1024) {
          throw new CustomerSafeError("Resume must be under 5 MB.", 400);
        }
        const id = existing?.id || newId();
        const saved = saveResumeFile(id, resumeFileName || "resume.pdf", buffer);
        resumePath = saved.resumePath;
        resumeName = saved.resumeName;
      }

      if (!resumeName) {
        throw new CustomerSafeError("Please upload your resume.", 400);
      }

      const savedProfile = await upsertStudentProfile({
        id: existing?.id || newId(),
        studentId: existing?.studentId,
        email,
        name: fields.name,
        phone: fields.phone,
        college: fields.college,
        passoutYear: fields.passoutYear,
        degree: fields.degree,
        resumePath,
        resumeName,
        picture: picture || existing?.picture || "",
      });

      res.json({
        ok: true,
        complete: savedProfile.complete,
        profile: publicStudentProfile(savedProfile),
      });
    } catch (err) {
      next(err);
    }
  },
);

studentsRoutes.get("/admin/students", requireAdmin, async (_req, res, next) => {
  try {
    const students = await listStudentProfiles();
    res.json({ ok: true, students });
  } catch (err) {
    next(err);
  }
});

studentsRoutes.get("/admin/students/:id/resume", requireAdmin, async (req, res, next) => {
  try {
    const profile = await getStudentProfileById(String(req.params.id || ""));
    if (!profile?.resumePath) throw new CustomerSafeError("Resume not found.", 404);
    sendResumeFile(res, profile.resumePath, profile.resumeName || "resume.pdf");
  } catch (err) {
    next(err);
  }
});
