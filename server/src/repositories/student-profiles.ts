import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { getPrisma, isPrismaConfigured } from "../db/prisma.js";
import { openField, sealField } from "../security/field-crypto.js";
import * as json from "./json-store.js";

export type StudentProfileRecord = {
  id: string;
  /** Permanent Syncpedia student code — unique, never reused. */
  studentId: string;
  email: string;
  name: string;
  phone: string;
  college: string;
  passoutYear: string;
  degree: string;
  resumePath: string;
  resumeName: string;
  picture: string;
  complete: boolean;
  createdAt: string;
  updatedAt: string;
};

const STORE = "student-profiles.json";
const STUDENT_ID_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function toIso(d: Date | string | null | undefined): string {
  if (!d) return new Date().toISOString();
  return d instanceof Date ? d.toISOString() : String(d);
}

function normalizeEmail(email: string): string {
  return String(email || "")
    .trim()
    .toLowerCase();
}

function profileToPublic(p: StudentProfileRecord) {
  return {
    id: p.id,
    studentId: p.studentId,
    email: p.email,
    name: p.name,
    phone: p.phone,
    college: p.college,
    passoutYear: p.passoutYear,
    degree: p.degree,
    resumeName: p.resumeName,
    picture: p.picture,
    complete: Boolean(p.complete),
    createdAt: p.createdAt,
    updatedAt: p.updatedAt,
  };
}

function rowToRecord(row: any): StudentProfileRecord {
  return {
    id: row.id,
    studentId: String(row.studentId || ""),
    email: normalizeEmail(row.email),
    name: String(row.name || ""),
    phone: openField(String(row.phone || "")),
    college: String(row.college || ""),
    passoutYear: String(row.passoutYear || ""),
    degree: String(row.degree || ""),
    resumePath: String(row.resumePath || ""),
    resumeName: String(row.resumeName || ""),
    picture: String(row.picture || ""),
    complete: Boolean(row.complete),
    createdAt: toIso(row.createdAt),
    updatedAt: toIso(row.updatedAt),
  };
}

function isComplete(p: Pick<StudentProfileRecord, "name" | "phone" | "college" | "passoutYear" | "degree" | "resumeName">) {
  return Boolean(
    p.name?.trim() &&
      p.phone?.trim() &&
      (p.college?.trim().length ?? 0) >= 2 &&
      p.passoutYear?.trim() &&
      p.degree?.trim() &&
      p.resumeName?.trim(),
  );
}

function readAllJson(): StudentProfileRecord[] {
  return json.readJson<StudentProfileRecord[]>(STORE, []);
}

function writeAllJson(rows: StudentProfileRecord[]) {
  json.writeJson(STORE, rows);
}

export function resumesDir(): string {
  const dir = path.join(json.ensureDataDir(), "resumes");
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

function mintStudentIdCode(): string {
  const bytes = crypto.randomBytes(8);
  let body = "";
  for (let i = 0; i < 8; i += 1) {
    body += STUDENT_ID_ALPHABET[bytes[i]! % STUDENT_ID_ALPHABET.length];
  }
  return `SYNC-${body}`;
}

async function studentIdTaken(code: string): Promise<boolean> {
  if (isPrismaConfigured()) {
    try {
      const row = await getPrisma().studentProfile.findUnique({ where: { studentId: code } });
      if (row) return true;
    } catch (err) {
      console.error("[syncpedia] studentId lookup", err);
    }
  }
  return readAllJson().some((p) => p.studentId === code);
}

/** Allocate a never-before-used Syncpedia student ID. */
export async function allocateUniqueStudentId(): Promise<string> {
  for (let attempt = 0; attempt < 24; attempt += 1) {
    const code = mintStudentIdCode();
    if (!(await studentIdTaken(code))) return code;
  }
  // Extremely unlikely collision path — time-salted fallback still checked for uniqueness.
  const fallback = `SYNC-${Date.now().toString(36).toUpperCase()}${crypto.randomBytes(2).toString("hex").toUpperCase()}`;
  if (await studentIdTaken(fallback)) {
    throw new Error("student_id_allocation_failed");
  }
  return fallback;
}

export async function getStudentProfile(email: string): Promise<StudentProfileRecord | null> {
  const key = normalizeEmail(email);
  if (!key) return null;

  if (isPrismaConfigured()) {
    try {
      const row = await getPrisma().studentProfile.findUnique({ where: { email: key } });
      if (row) return rowToRecord(row);
    } catch (err) {
      console.error("[syncpedia] studentProfile get", err);
    }
  }

  return (() => {
    const found = readAllJson().find((p) => p.email === key);
    if (!found) return null;
    return { ...found, phone: openField(found.phone), studentId: found.studentId || "" };
  })();
}

export async function getStudentProfileById(id: string): Promise<StudentProfileRecord | null> {
  const key = String(id || "").trim();
  if (!key) return null;
  if (isPrismaConfigured()) {
    try {
      const row = await getPrisma().studentProfile.findUnique({ where: { id: key } });
      if (row) return rowToRecord(row);
    } catch (err) {
      console.error("[syncpedia] studentProfile getById", err);
    }
  }
  const found = readAllJson().find((p) => p.id === key);
  if (!found) return null;
  return { ...found, phone: openField(found.phone), studentId: found.studentId || "" };
}

/**
 * First Google sign-in creates a permanent studentId (unique).
 * Returning students keep the same id forever — never regenerated.
 */
export async function ensureStudentAccount(input: {
  email: string;
  name?: string;
  picture?: string;
}): Promise<StudentProfileRecord> {
  const email = normalizeEmail(input.email);
  const existing = await getStudentProfile(email);
  if (existing?.studentId) {
    // Optionally refresh name/picture only — never touch studentId.
    if ((input.name && input.name !== existing.name) || (input.picture && input.picture !== existing.picture)) {
      return upsertStudentProfile({
        ...existing,
        name: input.name || existing.name,
        picture: input.picture || existing.picture,
      });
    }
    return existing;
  }

  const now = new Date().toISOString();
  const studentId = existing?.studentId || (await allocateUniqueStudentId());
  const next: StudentProfileRecord = {
    id: existing?.id || json.newId(),
    studentId,
    email,
    name: String(input.name || existing?.name || email.split("@")[0] || "Student").slice(0, 120),
    phone: existing?.phone || "",
    college: existing?.college || "",
    passoutYear: existing?.passoutYear || "",
    degree: existing?.degree || "",
    resumePath: existing?.resumePath || "",
    resumeName: existing?.resumeName || "",
    picture: String(input.picture || existing?.picture || "").slice(0, 500),
    complete: false,
    createdAt: existing?.createdAt || now,
    updatedAt: now,
  };
  next.complete = isComplete(next);
  return upsertStudentProfile(next);
}

export async function upsertStudentProfile(
  input: Omit<StudentProfileRecord, "createdAt" | "updatedAt" | "complete" | "studentId"> & {
    complete?: boolean;
    studentId?: string;
  },
): Promise<StudentProfileRecord> {
  const email = normalizeEmail(input.email);
  const now = new Date().toISOString();
  const existing = await getStudentProfile(email);
  // Permanent ID: keep existing forever; only assign once for brand-new rows.
  const studentId = existing?.studentId || input.studentId || (await allocateUniqueStudentId());
  const next: StudentProfileRecord = {
    id: existing?.id || input.id,
    studentId,
    email,
    name: input.name,
    phone: input.phone,
    college: input.college,
    passoutYear: input.passoutYear,
    degree: input.degree,
    resumePath: input.resumePath || existing?.resumePath || "",
    resumeName: input.resumeName || existing?.resumeName || "",
    picture: input.picture || existing?.picture || "",
    complete: false,
    createdAt: existing?.createdAt || now,
    updatedAt: now,
  };
  next.complete = isComplete(next);
  const phoneSealed = sealField(next.phone);

  if (isPrismaConfigured()) {
    try {
      const row = await getPrisma().studentProfile.upsert({
        where: { email },
        create: {
          id: next.id,
          studentId: next.studentId,
          email: next.email,
          name: next.name,
          phone: phoneSealed,
          college: next.college,
          passoutYear: next.passoutYear,
          degree: next.degree,
          resumePath: next.resumePath,
          resumeName: next.resumeName,
          picture: next.picture,
          complete: next.complete,
          createdAt: new Date(next.createdAt),
          updatedAt: new Date(next.updatedAt),
        },
        update: {
          // studentId intentionally omitted from update — immutable once set
          name: next.name,
          phone: phoneSealed,
          college: next.college,
          passoutYear: next.passoutYear,
          degree: next.degree,
          resumePath: next.resumePath,
          resumeName: next.resumeName,
          picture: next.picture,
          complete: next.complete,
          updatedAt: new Date(next.updatedAt),
        },
      });
      // Backfill studentId for legacy rows that somehow lack it
      if (!row.studentId && next.studentId) {
        const fixed = await getPrisma().studentProfile.update({
          where: { email },
          data: { studentId: next.studentId },
        });
        return rowToRecord(fixed);
      }
      return rowToRecord(row);
    } catch (err) {
      console.error("[syncpedia] studentProfile upsert", err);
    }
  }

  const all = readAllJson();
  const stored = { ...next, phone: phoneSealed };
  const idx = all.findIndex((p) => p.email === email);
  if (idx >= 0) {
    stored.studentId = all[idx]!.studentId || stored.studentId;
    all[idx] = stored;
  } else all.unshift(stored);
  writeAllJson(all);
  return { ...next, studentId: stored.studentId };
}

export async function listStudentProfiles(): Promise<ReturnType<typeof profileToPublic>[]> {
  if (isPrismaConfigured()) {
    try {
      const rows = await getPrisma().studentProfile.findMany({ orderBy: { updatedAt: "desc" } });
      return rows.map((r) => profileToPublic(rowToRecord(r)));
    } catch (err) {
      console.error("[syncpedia] studentProfile list", err);
    }
  }
  return readAllJson()
    .slice()
    .sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)))
    .map((p) => profileToPublic({ ...p, phone: openField(p.phone) }));
}

export function publicStudentProfile(p: StudentProfileRecord | null) {
  if (!p) return null;
  return profileToPublic(p);
}

export function saveResumeFile(id: string, originalName: string, buffer: Buffer): { resumePath: string; resumeName: string } {
  const safeBase = String(originalName || "resume")
    .replace(/[^a-zA-Z0-9._-]+/g, "_")
    .slice(0, 80);
  const ext = path.extname(safeBase).toLowerCase() || ".pdf";
  const allowed = new Set([".pdf", ".doc", ".docx"]);
  const useExt = allowed.has(ext) ? ext : ".pdf";
  const fileName = `${id}${useExt}`;
  const resumePath = path.join(resumesDir(), fileName);
  fs.writeFileSync(resumePath, buffer);
  return { resumePath, resumeName: safeBase.endsWith(useExt) ? safeBase : `${safeBase}${useExt}` };
}
