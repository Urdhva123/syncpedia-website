import fs from "node:fs";
import path from "node:path";
import type { Response } from "express";
import { CustomerSafeError } from "../utils/customer-safe-error.js";
import { resumesDir } from "../repositories/student-profiles.js";

const MIME_BY_EXT: Record<string, string> = {
  ".pdf": "application/pdf",
  ".doc": "application/msword",
  ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
};

function resolveSafeResumePath(resumePath: string): string | null {
  const raw = String(resumePath || "").trim();
  if (!raw) return null;
  const abs = path.resolve(raw);
  const root = path.resolve(resumesDir());
  if (!abs.startsWith(root + path.sep) && abs !== root) return null;
  if (!fs.existsSync(abs) || !fs.statSync(abs).isFile()) return null;
  return abs;
}

export function sendResumeFile(
  res: Response,
  resumePath: string,
  resumeName: string,
): void {
  const abs = resolveSafeResumePath(resumePath);
  if (!abs) throw new CustomerSafeError("Resume file not found.", 404);
  const ext = path.extname(abs).toLowerCase();
  const mime = MIME_BY_EXT[ext] || "application/octet-stream";
  const downloadName = String(resumeName || path.basename(abs)).replace(/[^\w.\- ()]+/g, "_") || "resume.pdf";
  res.setHeader("Content-Type", mime);
  res.setHeader("Content-Disposition", `inline; filename="${downloadName}"`);
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.sendFile(abs);
}

export function inferResumeMime(fileName: string, mime?: string): string {
  const fromBody = String(mime || "").trim().toLowerCase();
  if (fromBody) return fromBody;
  const ext = path.extname(String(fileName || "")).toLowerCase();
  return MIME_BY_EXT[ext] || "";
}
