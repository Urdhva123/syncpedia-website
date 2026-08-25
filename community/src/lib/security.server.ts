import { createHmac, timingSafeEqual } from "node:crypto";
import { getRequest, getRequestHeader } from "@tanstack/react-start/server";

const rateBuckets = new Map<string, { count: number; resetAt: number }>();

export function normalizeEmail(email: string): string {
  const trimmed = email.trim().toLowerCase().slice(0, 120);
  const at = trimmed.lastIndexOf("@");
  if (at <= 0) return trimmed;

  let local = trimmed.slice(0, at);
  let domain = trimmed.slice(at + 1);

  if (domain === "googlemail.com") domain = "gmail.com";
  if (domain === "gmail.com") {
    local = local.split("+")[0]!.replace(/\./g, "");
  }

  return `${local}@${domain}`;
}

export function normalizeMobile(mobile: string): string {
  return mobile.replace(/\D/g, "").slice(0, 20);
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export function isValidMobile(mobile: string): boolean {
  return /^\d{7,15}$/.test(normalizeMobile(mobile));
}

export function isValidDeviceKey(key: string): boolean {
  return /^dev_[a-z0-9]{8,40}$/i.test(key);
}

export function isValidPublicId(id: string): boolean {
  return /^[a-z0-9_-]{4,32}$/i.test(id);
}

/** Strip control chars and tags from user-authored text. */
export function sanitizeUserText(text: string, maxLen: number): string {
  return text
    .replace(/<[^>]*>/g, "")
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "")
    .trim()
    .slice(0, maxLen);
}

export function safeEqual(a: string, b: string): boolean {
  const ba = Buffer.from(a);
  const bb = Buffer.from(b);
  if (ba.length !== bb.length) return false;
  return timingSafeEqual(ba, bb);
}

export function clientIp(): string {
  const req = getRequest();
  // Prefer headers set by our nginx / Cloudflare edge — do not trust client XFF alone.
  const cf = req.headers.get("cf-connecting-ip");
  if (cf?.trim()) return cf.trim();
  const real = req.headers.get("x-real-ip");
  if (real?.trim()) return real.trim();
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]?.trim() || "unknown";
  return "unknown";
}

/** Simple in-memory rate limit per key (IP + action). */
export function rateLimit(key: string, max = 12, windowMs = 60_000): void {
  const now = Date.now();
  const bucket = rateBuckets.get(key);
  if (!bucket || now > bucket.resetAt) {
    rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return;
  }
  bucket.count += 1;
  if (bucket.count > max) {
    throw new Error("Too many attempts. Please wait a moment and try again.");
  }
}

export function rateLimitAuth(action: string): void {
  // Tight auth window — stops online brute-force / OTP bombing from a single IP.
  rateLimit(`${action}:${clientIp()}`, 5, 15 * 60_000);
}

export const SECURITY_HEADERS: Record<string, string> = {
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
  "X-DNS-Prefetch-Control": "off",
  "Cross-Origin-Opener-Policy": "same-origin-allow-popups",
  // Allow admin.syncpedia.in to embed the community console (ops hub). No localhost in prod CSP.
  "Content-Security-Policy":
    process.env.NODE_ENV === "production"
      ? "frame-ancestors 'self' https://admin.syncpedia.in"
      : "frame-ancestors 'self' https://admin.syncpedia.in http://localhost:3000 http://127.0.0.1:3000 http://localhost:3001 http://127.0.0.1:3001",
};

export function applySecurityHeaders(headers: Headers): void {
  for (const [k, v] of Object.entries(SECURITY_HEADERS)) {
    if (!headers.has(k)) headers.set(k, v);
  }
}

// --- Admin session (httpOnly cookie) ---

export const ADMIN_COOKIE = "syncpedia_admin";

function adminSecret(): string {
  const s = process.env.ADMIN_SECRET?.trim();
  if (!s || s.length < 16) {
    throw new Error("Admin access is not configured on this server.");
  }
  return s;
}

export function createAdminSessionToken(): string {
  const secret = adminSecret();
  return createHmac("sha256", secret).update("syncpedia-admin-v1").digest("hex");
}

export function readAdminCookie(): string | null {
  const header = getRequestHeader("cookie");
  if (!header) return null;
  for (const part of header.split(/;\s*/)) {
    const eq = part.indexOf("=");
    if (eq === -1) continue;
    if (part.slice(0, eq) === ADMIN_COOKIE) return decodeURIComponent(part.slice(eq + 1));
  }
  return null;
}

export function isAdminSessionValid(): boolean {
  try {
    const token = readAdminCookie();
    if (!token) return false;
    return safeEqual(token, createAdminSessionToken());
  } catch {
    return false;
  }
}

export async function requireAdmin(): Promise<void> {
  if (!isAdminSessionValid()) {
    throw new Error("Unauthorized");
  }
}
