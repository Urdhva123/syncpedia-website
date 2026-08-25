/**
 * Meta Conversions API (server-side) — Syncpedia
 * Docs: POST https://graph.facebook.com/{v}/{PIXEL_ID}/events
 *
 * Env:
 *   META_PIXEL_ID=2321403888602996
 *   META_CAPI_ACCESS_TOKEN=...   (never commit)
 *   META_CAPI_TEST_EVENT_CODE=  (optional, Events Manager test)
 *   META_CAPI_API_VERSION=v21.0
 */
const crypto = require("crypto");

function metaCfg() {
  return {
    pixelId: String(process.env.META_PIXEL_ID || "2321403888602996").trim(),
    token: String(process.env.META_CAPI_ACCESS_TOKEN || "").trim(),
    testCode: String(process.env.META_CAPI_TEST_EVENT_CODE || "").trim(),
    apiVersion: String(process.env.META_CAPI_API_VERSION || "v21.0").trim(),
  };
}

const PIXEL_ID = String(process.env.META_PIXEL_ID || "2321403888602996").trim();

/** Lead type / app event → Meta standard event name */
const EVENT_MAP = {
  contact: "Lead",
  troy: "Lead",
  newsletter: "Lead",
  course_interest: "Lead",
  signup: "CompleteRegistration",
  student_google: "CompleteRegistration",
  job_apply: "SubmitApplication",
  mentor_apply: "SubmitApplication",
  whatsapp: "Contact",
  call: "Contact",
  view_content: "ViewContent",
  search: "Search",
  initiate_checkout: "InitiateCheckout",
  add_payment_info: "AddPaymentInfo",
  purchase: "Purchase",
  start_trial: "StartTrial",
  course_enroll: "StartTrial",
};

function sha256Norm(value) {
  const v = String(value || "")
    .trim()
    .toLowerCase();
  if (!v) return undefined;
  return crypto.createHash("sha256").update(v).digest("hex");
}

function hashPhone(phone) {
  const digits = String(phone || "").replace(/\D/g, "");
  if (digits.length < 8) return undefined;
  // India default: ensure country code for better match quality
  const e164 = digits.length === 10 ? `91${digits}` : digits;
  return sha256Norm(e164);
}

/**
 * @param {object} opts
 * @param {string} opts.eventName Meta standard name OR internal type (mapped)
 * @param {string} [opts.eventId] shared with browser Pixel for dedupe
 * @param {string} [opts.eventSourceUrl]
 * @param {string} [opts.clientUserAgent]
 * @param {string} [opts.clientIp]
 * @param {string} [opts.email]
 * @param {string} [opts.phone]
 * @param {string} [opts.externalId]
 * @param {string} [opts.fbp]
 * @param {string} [opts.fbc]
 * @param {number} [opts.value]
 * @param {string} [opts.currency]
 * @param {object} [opts.customData]
 * @param {number} [opts.eventTime] unix seconds
 */
async function sendMetaCapiEvent(opts) {
  const { pixelId, token, testCode, apiVersion } = metaCfg();
  if (!token || !pixelId) {
    return { ok: false, skipped: true, reason: "missing_token_or_pixel" };
  }

  const rawName = String(opts.eventName || "").trim();
  const eventName = EVENT_MAP[rawName] || rawName;
  if (!eventName) return { ok: false, skipped: true, reason: "no_event" };

  const eventTime =
    Number(opts.eventTime) > 0
      ? Math.floor(Number(opts.eventTime))
      : Math.floor(Date.now() / 1000);

  const userData = {
    client_user_agent: String(opts.clientUserAgent || "").slice(0, 512) || undefined,
  };
  if (opts.clientIp) userData.client_ip_address = String(opts.clientIp).slice(0, 64);
  const em = sha256Norm(opts.email);
  if (em) userData.em = [em];
  const ph = hashPhone(opts.phone);
  if (ph) userData.ph = [ph];
  const ext = sha256Norm(opts.externalId);
  if (ext) userData.external_id = [ext];
  if (opts.fbp) userData.fbp = String(opts.fbp).slice(0, 200);
  if (opts.fbc) userData.fbc = String(opts.fbc).slice(0, 200);

  // Drop undefined keys
  for (const k of Object.keys(userData)) {
    if (userData[k] === undefined) delete userData[k];
  }

  const customData = { ...(opts.customData || {}) };
  if (eventName === "Purchase" || opts.value != null) {
    customData.currency = String(opts.currency || customData.currency || "INR").toUpperCase();
    customData.value = Number(opts.value ?? customData.value ?? 0);
  }

  const event = {
    event_name: eventName,
    event_time: eventTime,
    action_source: "website",
    event_source_url: String(opts.eventSourceUrl || "https://www.syncpedia.in").slice(0, 1000),
    user_data: userData,
  };
  if (opts.eventId) event.event_id = String(opts.eventId).slice(0, 100);
  if (Object.keys(customData).length) event.custom_data = customData;

  const body = { data: [event] };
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
      return { ok: false, status: res.status, json };
    }
    return { ok: true, json };
  } catch (err) {
    console.error("[meta-capi] network", err?.message || err);
    return { ok: false, error: String(err?.message || err) };
  }
}

/** Fire-and-forget wrapper for request handlers */
function trackMetaCapi(opts) {
  void sendMetaCapiEvent(opts).catch(() => {});
}

module.exports = {
  PIXEL_ID,
  EVENT_MAP,
  sendMetaCapiEvent,
  trackMetaCapi,
};
