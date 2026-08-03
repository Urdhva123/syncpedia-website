import { createHash, createHmac, randomInt, timingSafeEqual } from "node:crypto";
import { normalizeMobile, safeEqual } from "./security.server";

const OTP_TTL_MS = 5 * 60_000;
const OTP_MAX_ATTEMPTS = 5;
const PHONE_SESSION_TTL_MS = 30 * 60_000;
const GRAPH_VERSION = "v21.0";

function authSecret(): string {
  const s = (process.env.AUTH_SECRET || process.env.ADMIN_SECRET || "").trim();
  if (!s || s.length < 16) {
    throw new Error("AUTH_SECRET (or ADMIN_SECRET) is not configured on this server.");
  }
  return s;
}

function whatsappConfig() {
  const token = (process.env.WHATSAPP_ACCESS_TOKEN || "").trim();
  const phoneNumberId = (process.env.WHATSAPP_PHONE_NUMBER_ID || "").trim();
  const templateName = (process.env.WHATSAPP_OTP_TEMPLATE_NAME || "").trim();
  const templateLang = (process.env.WHATSAPP_OTP_TEMPLATE_LANG || "en").trim() || "en";
  if (!token || !phoneNumberId || !templateName) {
    throw new Error("WhatsApp OTP is not configured. Set WHATSAPP_ACCESS_TOKEN, WHATSAPP_PHONE_NUMBER_ID, and WHATSAPP_OTP_TEMPLATE_NAME.");
  }
  return { token, phoneNumberId, templateName, templateLang };
}

/** Canonical mobile for DB identity (digits only; strip leading 91 for 12-digit India numbers). */
export function normalizeAuthMobile(mobile: string): string {
  let d = normalizeMobile(mobile);
  if (d.startsWith("00")) d = d.slice(2);
  if (d.startsWith("0")) d = d.slice(1);
  if (d.startsWith("91") && d.length === 12) d = d.slice(2);
  return d.slice(0, 15);
}

/** Meta Cloud API recipient without leading +. */
export function toWhatsAppRecipient(mobile: string): string {
  const d = normalizeAuthMobile(mobile);
  if (d.length === 10) return `91${d}`;
  return d;
}

export function isValidAuthMobile(mobile: string): boolean {
  const d = normalizeAuthMobile(mobile);
  return /^\d{10}$/.test(d) || /^\d{11,15}$/.test(d);
}

function hashOtp(mobile: string, code: string): string {
  return createHash("sha256").update(`${mobile}:${code}:${authSecret()}`).digest("hex");
}

function otpHashesEqual(a: string, b: string): boolean {
  try {
    const ba = Buffer.from(a, "hex");
    const bb = Buffer.from(b, "hex");
    if (ba.length !== bb.length || ba.length === 0) return false;
    return timingSafeEqual(ba, bb);
  } catch {
    return false;
  }
}

export function createPhoneSessionToken(mobile: string): string {
  const norm = normalizeAuthMobile(mobile);
  const exp = Date.now() + PHONE_SESSION_TTL_MS;
  const payload = `${norm}.${exp}`;
  const sig = createHmac("sha256", authSecret()).update(`phone-v1:${payload}`).digest("hex");
  return `${payload}.${sig}`;
}

export function verifyPhoneSessionToken(token: string, expectedMobile?: string): string {
  const parts = token.trim().split(".");
  if (parts.length !== 3) throw new Error("Phone verification expired. Request a new code.");
  const [mobile, expStr, sig] = parts;
  if (!mobile || !expStr || !sig) throw new Error("Phone verification expired. Request a new code.");
  const exp = Number(expStr);
  if (!Number.isFinite(exp) || Date.now() > exp) {
    throw new Error("Phone verification expired. Request a new code.");
  }
  const expectedSig = createHmac("sha256", authSecret()).update(`phone-v1:${mobile}.${exp}`).digest("hex");
  if (!safeEqual(sig, expectedSig)) {
    throw new Error("Phone verification invalid. Request a new code.");
  }
  const norm = normalizeAuthMobile(mobile);
  if (expectedMobile && normalizeAuthMobile(expectedMobile) !== norm) {
    throw new Error("Phone number does not match verification.");
  }
  if (!isValidAuthMobile(norm)) throw new Error("Invalid verified mobile.");
  return norm;
}

function generateOtpCode(): string {
  return String(randomInt(100000, 1000000));
}

async function postWhatsAppTemplate(
  token: string,
  phoneNumberId: string,
  payload: Record<string, unknown>,
): Promise<{ ok: true } | { ok: false; detail: string }> {
  const url = `https://graph.facebook.com/${GRAPH_VERSION}/${phoneNumberId}/messages`;
  const res = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });
  if (res.ok) return { ok: true };
  const text = await res.text().catch(() => "");
  let detail = text.slice(0, 240);
  try {
    const json = JSON.parse(text) as { error?: { message?: string } };
    if (json.error?.message) detail = json.error.message;
  } catch {
    /* keep raw */
  }
  return { ok: false, detail };
}

async function sendWhatsAppOtpMessage(recipient: string, code: string): Promise<void> {
  const { token, phoneNumberId, templateName, templateLang } = whatsappConfig();
  const buttonSubType = (process.env.WHATSAPP_OTP_BUTTON_SUBTYPE || "url").trim() || "url";

  const base = {
    messaging_product: "whatsapp",
    to: recipient,
    type: "template",
  };

  const withButton = {
    ...base,
    template: {
      name: templateName,
      language: { code: templateLang },
      components: [
        {
          type: "body",
          parameters: [{ type: "text", text: code }],
        },
        {
          type: "button",
          sub_type: buttonSubType,
          index: "0",
          parameters: [{ type: "text", text: code }],
        },
      ],
    },
  };

  const bodyOnly = {
    ...base,
    template: {
      name: templateName,
      language: { code: templateLang },
      components: [
        {
          type: "body",
          parameters: [{ type: "text", text: code }],
        },
      ],
    },
  };

  const first = await postWhatsAppTemplate(token, phoneNumberId, withButton);
  if (first.ok) return;

  const second = await postWhatsAppTemplate(token, phoneNumberId, bodyOnly);
  if (second.ok) return;

  throw new Error(`Could not send WhatsApp OTP: ${first.detail || second.detail}`);
}

type SqlClient = ReturnType<ReturnType<typeof import("./db.server").sql>>;

export async function issueWhatsAppOtp(s: SqlClient, mobileRaw: string): Promise<{ mobile: string; expiresInSec: number }> {
  if (!isValidAuthMobile(mobileRaw)) throw new Error("Enter a valid mobile number.");
  const mobile = normalizeAuthMobile(mobileRaw);
  const code = generateOtpCode();
  const codeHash = hashOtp(mobile, code);
  const expiresAt = new Date(Date.now() + OTP_TTL_MS);

  await s`
    INSERT INTO whatsapp_otp_challenges (mobile, code_hash, expires_at, attempts, created_at)
    VALUES (${mobile}, ${codeHash}, ${expiresAt.toISOString()}, 0, now())
    ON CONFLICT (mobile) DO UPDATE SET
      code_hash = EXCLUDED.code_hash,
      expires_at = EXCLUDED.expires_at,
      attempts = 0,
      created_at = now()
  `;

  await sendWhatsAppOtpMessage(toWhatsAppRecipient(mobile), code);

  return { mobile, expiresInSec: Math.floor(OTP_TTL_MS / 1000) };
}

export async function consumeWhatsAppOtp(s: SqlClient, mobileRaw: string, codeRaw: string): Promise<string> {
  if (!isValidAuthMobile(mobileRaw)) throw new Error("Enter a valid mobile number.");
  const mobile = normalizeAuthMobile(mobileRaw);
  const code = codeRaw.replace(/\D/g, "").slice(0, 8);
  if (!/^\d{6}$/.test(code)) throw new Error("Enter the 6-digit code from WhatsApp.");

  const rows = (await s`
    SELECT code_hash, expires_at, attempts
    FROM whatsapp_otp_challenges
    WHERE mobile = ${mobile}
    LIMIT 1
  `) as { code_hash: string; expires_at: string | Date; attempts: number }[];

  const row = rows[0];
  if (!row) throw new Error("No OTP requested for this number. Request a new code.");

  const expiresAt = new Date(row.expires_at).getTime();
  if (!Number.isFinite(expiresAt) || Date.now() > expiresAt) {
    await s`DELETE FROM whatsapp_otp_challenges WHERE mobile = ${mobile}`;
    throw new Error("Code expired. Request a new one.");
  }

  if ((row.attempts ?? 0) >= OTP_MAX_ATTEMPTS) {
    await s`DELETE FROM whatsapp_otp_challenges WHERE mobile = ${mobile}`;
    throw new Error("Too many incorrect attempts. Request a new code.");
  }

  const expected = hashOtp(mobile, code);
  if (!otpHashesEqual(expected, row.code_hash)) {
    await s`
      UPDATE whatsapp_otp_challenges
      SET attempts = attempts + 1
      WHERE mobile = ${mobile}
    `;
    throw new Error("Incorrect code. Try again.");
  }

  await s`DELETE FROM whatsapp_otp_challenges WHERE mobile = ${mobile}`;
  return mobile;
}
