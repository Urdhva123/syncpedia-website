/**
 * Meta Conversions API — used by api.syncpedia.in (Express apps server).
 * Hashes email / phone / external_id. Pair with browser Pixel via event_id.
 */
import { createHash } from "node:crypto";
import { getEnv } from "../config/env.js";

/** Lead type / app event → Meta standard event name */
export const META_EVENT_MAP: Record<string, string> = {
  contact: "Lead",
  troy: "Lead",
  newsletter: "Lead",
  course_interest: "Lead",
  course_enroll: "StartTrial",
  internship_apply: "SubmitApplication",
  signup: "CompleteRegistration",
  student_google: "CompleteRegistration",
  job_apply: "SubmitApplication",
  mentor_apply: "SubmitApplication",
  partner_apply: "SubmitApplication",
  whatsapp: "Contact",
  call: "Contact",
  view_content: "ViewContent",
  search: "Search",
  initiate_checkout: "InitiateCheckout",
  add_payment_info: "AddPaymentInfo",
  purchase: "Purchase",
  start_trial: "StartTrial",
};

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
  eventTime?: number;
};

function metaCfg() {
  const env = getEnv() as ReturnType<typeof getEnv> & {
    META_PIXEL_ID?: string;
    META_CAPI_ACCESS_TOKEN?: string;
    META_CAPI_TEST_EVENT_CODE?: string;
    META_CAPI_API_VERSION?: string;
  };
  return {
    pixelId: String(env.META_PIXEL_ID || process.env.META_PIXEL_ID || "2321403888602996").trim(),
    token: String(env.META_CAPI_ACCESS_TOKEN || process.env.META_CAPI_ACCESS_TOKEN || "").trim(),
    testCode: String(env.META_CAPI_TEST_EVENT_CODE || process.env.META_CAPI_TEST_EVENT_CODE || "").trim(),
    apiVersion: String(env.META_CAPI_API_VERSION || process.env.META_CAPI_API_VERSION || "v21.0").trim(),
  };
}

export async function sendMetaCapiEvent(opts: MetaCapiOpts) {
  const { pixelId, token, testCode, apiVersion } = metaCfg();
  if (!token || !pixelId) {
    return { ok: false as const, skipped: true as const, reason: "missing_token_or_pixel" };
  }

  const rawName = String(opts.eventName || "").trim();
  const eventName = META_EVENT_MAP[rawName] || rawName;
  if (!eventName) return { ok: false as const, skipped: true as const, reason: "no_event" };

  const eventTime =
    Number(opts.eventTime) > 0 ? Math.floor(Number(opts.eventTime)) : Math.floor(Date.now() / 1000);

  const userData: Record<string, unknown> = {};
  if (opts.clientUserAgent) userData.client_user_agent = String(opts.clientUserAgent).slice(0, 512);
  if (opts.clientIp) userData.client_ip_address = String(opts.clientIp).slice(0, 64);
  const em = sha256Norm(opts.email);
  if (em) userData.em = [em];
  const ph = hashPhone(opts.phone);
  if (ph) userData.ph = [ph];
  const ext = sha256Norm(opts.externalId);
  if (ext) userData.external_id = [ext];
  if (opts.fbp) userData.fbp = String(opts.fbp).slice(0, 200);
  if (opts.fbc) userData.fbc = String(opts.fbc).slice(0, 200);

  const customData: Record<string, unknown> = { ...(opts.customData || {}) };
  if (eventName === "Purchase" || opts.value != null) {
    customData.currency = String(opts.currency || customData.currency || "INR").toUpperCase();
    customData.value = Number(opts.value ?? customData.value ?? 0);
  }

  const event: Record<string, unknown> = {
    event_name: eventName,
    event_time: eventTime,
    action_source: "website",
    event_source_url: String(opts.eventSourceUrl || "https://www.syncpedia.in").slice(0, 1000),
    user_data: userData,
  };
  if (opts.eventId) event.event_id = String(opts.eventId).slice(0, 100);
  if (Object.keys(customData).length) event.custom_data = customData;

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
      console.error("[meta-capi]", eventName, res.status, JSON.stringify(json).slice(0, 400));
      return { ok: false as const, status: res.status, json };
    }
    return { ok: true as const, json };
  } catch (err) {
    console.error("[meta-capi] network", err);
    return { ok: false as const, error: String(err) };
  }
}

/** Fire-and-forget */
export function trackMetaCapi(opts: MetaCapiOpts) {
  void sendMetaCapiEvent(opts).catch(() => {});
}
