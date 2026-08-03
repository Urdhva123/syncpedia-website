import { createHmac, timingSafeEqual } from "node:crypto";
import { getRequestHeader, setResponseHeader } from "@tanstack/react-start/server";

/** Durable browser session — survives close/reopen (WhatsApp / Google login). */
export const USER_SESSION_COOKIE = "syncpedia_user_session";

const MAX_AGE_SEC = 60 * 60 * 24 * 180; // 180 days

function sessionSecret(): string {
  const s =
    process.env.AUTH_SECRET?.trim() ||
    process.env.ADMIN_SECRET?.trim() ||
    process.env.SESSION_SECRET?.trim() ||
    "";
  if (s.length >= 16) return s;
  // Fallback so cookie still works if secrets are short — prefer setting AUTH_SECRET
  return `syncpedia-fallback-${process.env.NODE_ENV || "dev"}-v1-please-set-auth-secret`;
}

function b64url(buf: Buffer): string {
  return buf
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

function fromB64url(s: string): Buffer {
  const pad = s.length % 4 === 0 ? "" : "=".repeat(4 - (s.length % 4));
  const b64 = s.replace(/-/g, "+").replace(/_/g, "/") + pad;
  return Buffer.from(b64, "base64");
}

export type UserSessionPayload = {
  uniqueId: string;
  deviceKey: string;
  exp: number;
};

export function createUserSessionToken(uniqueId: string, deviceKey: string): string {
  const exp = Math.floor(Date.now() / 1000) + MAX_AGE_SEC;
  const body = `${uniqueId.trim().toUpperCase()}.${deviceKey}.${exp}`;
  const sig = createHmac("sha256", sessionSecret()).update(`user-sess-v1:${body}`).digest();
  return `${body}.${b64url(sig)}`;
}

export function verifyUserSessionToken(token: string): UserSessionPayload | null {
  try {
    const parts = token.trim().split(".");
    if (parts.length !== 4) return null;
    const [uniqueId, deviceKey, expStr, sig] = parts;
    if (!uniqueId || !deviceKey || !expStr || !sig) return null;
    const exp = Number(expStr);
    if (!Number.isFinite(exp) || exp * 1000 < Date.now()) return null;
    const body = `${uniqueId}.${deviceKey}.${exp}`;
    const expected = createHmac("sha256", sessionSecret()).update(`user-sess-v1:${body}`).digest();
    const got = fromB64url(sig);
    if (got.length !== expected.length || !timingSafeEqual(got, expected)) return null;
    if (!/^dev_[a-z0-9]{8,40}$/i.test(deviceKey)) return null;
    if (!/^SP-[A-Z0-9-]{4,12}$/i.test(uniqueId)) return null;
    return { uniqueId: uniqueId.toUpperCase(), deviceKey, exp };
  } catch {
    return null;
  }
}

export function readUserSessionCookie(): string | null {
  const header = getRequestHeader("cookie");
  if (!header) return null;
  for (const part of header.split(/;\s*/)) {
    const eq = part.indexOf("=");
    if (eq === -1) continue;
    if (part.slice(0, eq) === USER_SESSION_COOKIE) {
      try {
        return decodeURIComponent(part.slice(eq + 1));
      } catch {
        return part.slice(eq + 1);
      }
    }
  }
  return null;
}

export function setUserSessionCookie(uniqueId: string, deviceKey: string): void {
  const token = createUserSessionToken(uniqueId, deviceKey);
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  setResponseHeader(
    "Set-Cookie",
    `${USER_SESSION_COOKIE}=${encodeURIComponent(token)}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${MAX_AGE_SEC}${secure}`,
  );
}

export function clearUserSessionCookie(): void {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  setResponseHeader(
    "Set-Cookie",
    `${USER_SESSION_COOKIE}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0${secure}`,
  );
}
