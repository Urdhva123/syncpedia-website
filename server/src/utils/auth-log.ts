import type { Request } from "express";
import { createLead, newId } from "../repositories/prisma-store.js";
import { clean } from "./clean.js";
import { extractClientIp } from "./client-ip.js";
import { trackLoginAndAlert } from "../services/login-security.service.js";

export type AuthLogType = "admin_login" | "admin_logout" | "student_login" | "student_logout";

export const AUTH_LOG_TYPES: AuthLogType[] = [
  "admin_login",
  "admin_logout",
  "student_login",
  "student_logout",
];

export { AUDIT_LOG_TYPES, isAuditLogType } from "./audit-types.js";

export function isAuthLogType(type?: string): boolean {
  return AUTH_LOG_TYPES.includes(String(type || "") as AuthLogType);
}

/** Best-effort audit row — never throws to callers. */
export async function logAuthEvent(
  req: Request,
  opts: {
    type: AuthLogType;
    email: string;
    name?: string;
  },
): Promise<void> {
  try {
    const email = clean(opts.email, 120).toLowerCase();
    if (!email) return;
    const isAdmin = opts.type.startsWith("admin");
    const ip = extractClientIp(req);
    await createLead({
      id: newId(),
      type: opts.type,
      name: clean(opts.name, 80) || email.split("@")[0] || "",
      email,
      phone: "",
      source: isAdmin ? "admin.syncpedia.in" : "students.syncpedia.in",
      details: {
        clientIp: ip,
        surface: isAdmin ? "admin" : "students",
        event: opts.type.includes("logout") ? "logout" : "login",
        formId: opts.type,
      },
      referrer: clean(String(req.headers.referer || req.headers.referrer || ""), 300),
      userAgent: clean(String(req.headers["user-agent"] || ""), 300),
      status: opts.type.includes("logout") ? "signed_out" : "signed_in",
      createdAt: new Date().toISOString(),
    });

    if (opts.type === "admin_login" || opts.type === "student_login") {
      await trackLoginAndAlert(req, {
        surface: isAdmin ? "admin" : "students",
        event: "login",
        email,
        name: opts.name,
        ip,
      });
    }
  } catch (err) {
    console.error("[Syncpedia] auth log failed", err);
  }
}
