/** Login / logout / security rows — not CRM leads. */
export const AUDIT_LOG_TYPES = [
  "admin_login",
  "admin_logout",
  "student_login",
  "student_logout",
  "security_alert",
  "login",
] as const;

export type AuditLogType = (typeof AUDIT_LOG_TYPES)[number];

export function isAuditLogType(type?: string): boolean {
  return (AUDIT_LOG_TYPES as readonly string[]).includes(String(type || ""));
}
