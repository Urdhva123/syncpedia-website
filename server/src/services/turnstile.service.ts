import { createHash } from "node:crypto";
import { getEnv } from "../config/env.js";
import { getRedis } from "../cache/redis.js";
import { CustomerSafeError } from "../utils/customer-safe-error.js";

const VERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";
const REPLAY_TTL_MS = 5 * 60 * 1000;
const SAFE_FAIL = "Something went wrong. Please try again shortly.";

export function isTurnstileEnabled(): boolean {
  const env = getEnv();
  return Boolean(env.TURNSTILE_SECRET_KEY && env.TURNSTILE_SITE_KEY);
}

export function turnstilePublicConfig(): { enabled: boolean; siteKey: string } {
  const env = getEnv();
  const enabled = isTurnstileEnabled();
  return {
    enabled,
    siteKey: enabled ? env.TURNSTILE_SITE_KEY : "",
  };
}

function tokenFingerprint(token: string): string {
  return createHash("sha256").update(token).digest("hex").slice(0, 32);
}

async function markUsedOrReject(token: string): Promise<void> {
  const redis = getRedis();
  if (!redis) return;
  try {
    const key = `turnstile:used:${tokenFingerprint(token)}`;
    const ok = await redis.set(key, "1", "PX", REPLAY_TTL_MS, "NX");
    if (ok !== "OK") {
      console.warn("[turnstile] replayed token rejected");
      throw new CustomerSafeError(SAFE_FAIL, 400);
    }
  } catch (err) {
    if (err instanceof CustomerSafeError) throw err;
    /* Redis soft-fail: Cloudflare still rejects true replays */
  }
}

type SiteverifyResponse = {
  success?: boolean;
  "error-codes"?: string[];
};

/**
 * Verify a Turnstile token with Cloudflare.
 * No-ops (allows) when Turnstile keys are not configured.
 */
export async function verifyTurnstileToken(
  token: string,
  remoteip?: string,
): Promise<void> {
  if (!isTurnstileEnabled()) return;

  const trimmed = String(token || "").trim();
  if (!trimmed) {
    throw new CustomerSafeError(SAFE_FAIL, 400);
  }

  await markUsedOrReject(trimmed);

  const env = getEnv();
  const body = new URLSearchParams();
  body.set("secret", env.TURNSTILE_SECRET_KEY);
  body.set("response", trimmed);
  if (remoteip) body.set("remoteip", remoteip);

  let data: SiteverifyResponse;
  try {
    const res = await fetch(VERIFY_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body,
    });
    data = (await res.json()) as SiteverifyResponse;
  } catch (err) {
    console.error("[turnstile] siteverify failed", err);
    throw new CustomerSafeError(SAFE_FAIL, 503);
  }

  if (!data.success) {
    console.warn("[turnstile] invalid token", data["error-codes"] || []);
    throw new CustomerSafeError(SAFE_FAIL, 400);
  }
}
