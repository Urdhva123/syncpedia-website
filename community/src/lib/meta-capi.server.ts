/**
 * Meta Conversions API for app.syncpedia.in (server-only).
 * Hashes email / phone / external_id (SHA-256). Always sends client_user_agent when available.
 */
import { createHash } from "node:crypto";
import { getEnv } from "./env.server";

function metaCfg() {
  return {
    pixelId: (getEnv("META_PIXEL_ID") || "2321403888602996").trim(),
    token: getEnv("META_CAPI_ACCESS_TOKEN").trim(),
    testCode: getEnv("META_CAPI_TEST_EVENT_CODE").trim(),
    apiVersion: (getEnv("META_CAPI_API_VERSION") || "v21.0").trim(),
  };
}

function sha256Norm(value: string | undefined | null) {
  const v = String(value || "")
    .trim()
    .toLowerCase();
  if (!v) return undefined;
  return createHash("sha256").update(v).digest("hex");
}

function hashPhone(phone: string | undefined | null) {
  const digits = String(phone || "").replace(/\D/g, "");
  if (digits.length < 8) return undefined;
  const e164 = digits.length === 10 ? `91${digits}` : digits;
  return sha256Norm(e164);
}

export type MetaCapiOpts = {
  eventName: string;
  eventId?: string;
  eventSourceUrl?: string;
  clientUserAgent?: string;
  clientIp?: string;
  email?: string;
  phone?: string;
  externalId?: string;
  fbp?: string;
  fbc?: string;
  value?: number;
  currency?: string;
  customData?: Record<string, unknown>;
};

export async function sendCommunityMetaEvent(opts: MetaCapiOpts) {
  const { pixelId, token, testCode, apiVersion } = metaCfg();
  if (!token || !pixelId) return { ok: false as const, skipped: true as const };

  const user_data: Record<string, unknown> = {};
  if (opts.clientUserAgent) {
    user_data.client_user_agent = String(opts.clientUserAgent).slice(0, 512);
  }
  if (opts.clientIp) user_data.client_ip_address = String(opts.clientIp).slice(0, 64);

  const em = sha256Norm(opts.email);
  if (em) user_data.em = [em];
  const ph = hashPhone(opts.phone);
  if (ph) user_data.ph = [ph];
  const ext = sha256Norm(opts.externalId);
  if (ext) user_data.external_id = [ext];
  if (opts.fbp) user_data.fbp = String(opts.fbp).slice(0, 200);
  if (opts.fbc) user_data.fbc = String(opts.fbc).slice(0, 200);

  const custom_data: Record<string, unknown> = { ...(opts.customData || {}) };
  if (opts.value != null || opts.eventName === "Purchase") {
    custom_data.currency = String(opts.currency || custom_data.currency || "INR").toUpperCase();
    custom_data.value = Number(opts.value ?? custom_data.value ?? 0);
  }

  const event: Record<string, unknown> = {
    event_name: opts.eventName,
    event_time: Math.floor(Date.now() / 1000),
    action_source: "website",
    event_source_url: (opts.eventSourceUrl || "https://app.syncpedia.in/").slice(0, 1000),
    user_data,
  };
  if (opts.eventId) event.event_id = String(opts.eventId).slice(0, 100);
  if (Object.keys(custom_data).length) event.custom_data = custom_data;

  const body: Record<string, unknown> = { data: [event] };
  if (testCode) body.test_event_code = testCode;

  const url = `https://graph.facebook.com/${apiVersion}/${encodeURIComponent(pixelId)}/events?access_token=${encodeURIComponent(token)}`;
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      console.error("[meta-capi app]", opts.eventName, res.status, JSON.stringify(json).slice(0, 300));
      return { ok: false as const, json };
    }
    return { ok: true as const, json };
  } catch (e) {
    console.error("[meta-capi app]", e);
    return { ok: false as const };
  }
}

/** Fire-and-forget */
export function trackMeta(opts: MetaCapiOpts) {
  void sendCommunityMetaEvent(opts).catch(() => {});
}

export function trackCommunityMetaRegistration(opts: {
  uniqueId: string;
  email?: string;
  phone?: string;
  userAgent?: string;
}) {
  const base = {
    eventSourceUrl: "https://app.syncpedia.in/",
    clientUserAgent: opts.userAgent,
    email: opts.email,
    phone: opts.phone,
    externalId: opts.uniqueId,
  };
  trackMeta({
    ...base,
    eventName: "CompleteRegistration",
    eventId: `reg_${opts.uniqueId}`,
  });
  trackMeta({
    ...base,
    eventName: "StartTrial",
    eventId: `trial_${opts.uniqueId}`,
  });
}
