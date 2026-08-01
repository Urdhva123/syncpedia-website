import crypto from "node:crypto";
import { getEnv } from "../config/env.js";
import {
  sessionDel,
  sessionGet,
  sessionSet,
  studentSessionDel,
  studentSessionGet,
  studentSessionSet,
  type AdminSession,
  type StudentSession,
} from "./session-store.js";

export type { AdminSession, StudentSession };

export async function createAdminSession(email: string): Promise<string> {
  const token = crypto.randomBytes(24).toString("hex");
  const session: AdminSession = {
    email,
    exp: Date.now() + getEnv().SESSION_TTL_SECONDS * 1000,
    role: "admin",
  };
  await sessionSet(token, session);
  return token;
}

export async function getAdminSession(token: string): Promise<AdminSession | null> {
  return sessionGet(token);
}

export async function revokeAdminSession(token: string): Promise<void> {
  await sessionDel(token);
}

/** Opaque Redis/memory student session (preferred). */
export async function createStudentSession(email: string): Promise<string> {
  const token = crypto.randomBytes(24).toString("hex");
  const session: StudentSession = {
    email: email.toLowerCase(),
    exp: Date.now() + getEnv().SESSION_TTL_SECONDS * 1000,
    role: "student",
  };
  await studentSessionSet(token, session);
  return token;
}

export async function getStudentSession(token: string): Promise<StudentSession | null> {
  return studentSessionGet(token);
}

export async function revokeStudentSession(token: string): Promise<void> {
  await studentSessionDel(token);
}

/** Legacy deterministic token — only accepted when STUDENT_LEGACY_TOKENS=true. */
export function studentTokenForEmail(email: string): string {
  return crypto.createHash("sha256").update(`${email}::google::syncpedia-student`).digest("hex");
}

export async function resolveStudentAuth(
  token: string,
  claimedEmail: string,
): Promise<{ email: string; token: string; legacy: boolean } | null> {
  const email = claimedEmail.toLowerCase().trim();
  if (!token || !email) return null;

  const opaque = await getStudentSession(token);
  if (opaque?.email && opaque.email === email) {
    return { email, token, legacy: false };
  }

  if (getEnv().STUDENT_LEGACY_TOKENS && studentTokenForEmail(email) === token) {
    return { email, token, legacy: true };
  }
  return null;
}
