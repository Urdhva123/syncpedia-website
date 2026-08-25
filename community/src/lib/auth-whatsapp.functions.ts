import { createServerFn } from "@tanstack/react-start";
import { isValidDeviceKey, rateLimit, rateLimitAuth, clientIp } from "./security.server";
import {
  consumeWhatsAppOtp,
  createPhoneSessionToken,
  isValidAuthMobile,
  issueWhatsAppOtp,
  normalizeAuthMobile,
} from "./whatsapp-otp.server";
import type { DbProfile } from "./profiles.functions";

export type WhatsAppOtpVerifyResult =
  | { status: "logged_in"; profile: DbProfile }
  | { status: "needs_onboarding"; mobile: string; phoneSession: string };

async function loadProfileByMobile(s: ReturnType<ReturnType<typeof import("./db.server").sql>>, mobile: string) {
  const norm = normalizeAuthMobile(mobile);
  const with91 = norm.length === 10 ? `91${norm}` : norm;
  const rows = (await s`
    SELECT id, device_key, name, mobile, gmail, year, college, role, unique_id, company, experience, branch, department,
           COALESCE(avatar_icon, '') AS avatar_icon, COALESCE(avatar_color, '') AS avatar_color,
           COALESCE(google_sub, '') AS google_sub, created_at
    FROM profiles
    WHERE mobile = ${norm} OR mobile = ${with91}
    LIMIT 1
  `) as DbProfile[];
  return rows[0] ?? null;
}

export const requestWhatsAppOtp = createServerFn({ method: "POST" })
  .inputValidator((d: { mobile: string }) => {
    if (!isValidAuthMobile(d.mobile)) throw new Error("Enter a valid 10-digit mobile number.");
    return { mobile: d.mobile };
  })
  .handler(async ({ data }) => {
    rateLimitAuth("wa-otp-request");
    rateLimit(`wa-otp-mobile:${normalizeAuthMobile(data.mobile)}`, 3, 15 * 60_000);
    rateLimit(`wa-otp-ip:${clientIp()}`, 5, 15 * 60_000);

    const { getFeatureFlags } = await import("./feature-flags.functions");
    const flags = await getFeatureFlags();
    if (!flags.otpWhatsapp) {
      throw new Error("WhatsApp OTP is turned off in admin. Use Google sign-in.");
    }

    const { ensureSchema } = await import("./db-ensure.server");
    const { sql } = await import("./db.server");
    await ensureSchema();
    const result = await issueWhatsAppOtp(sql(), data.mobile);
    return {
      ok: true as const,
      mobile: result.mobile,
      expiresInSec: result.expiresInSec,
    };
  });

export const verifyWhatsAppOtp = createServerFn({ method: "POST" })
  .inputValidator((d: { mobile: string; code: string; deviceKey: string }) => {
    if (!isValidDeviceKey(d.deviceKey)) throw new Error("Device key required");
    if (!isValidAuthMobile(d.mobile)) throw new Error("Enter a valid mobile number.");
    if (!d.code?.trim()) throw new Error("Enter the OTP from WhatsApp.");
    return { mobile: d.mobile, code: d.code, deviceKey: d.deviceKey };
  })
  .handler(async ({ data }): Promise<WhatsAppOtpVerifyResult> => {
    rateLimitAuth("wa-otp-verify");
    rateLimit(`wa-otp-verify:${normalizeAuthMobile(data.mobile)}`, 12, 15 * 60_000);

    const { ensureSchema } = await import("./db-ensure.server");
    const { sql } = await import("./db.server");
    await ensureSchema();
    const s = sql();

    const mobile = await consumeWhatsAppOtp(s, data.mobile, data.code);
    const found = await loadProfileByMobile(s, mobile);

    if (found) {
      const { claimDeviceKeyForProfile } = await import("./profile-auth.server");
      const { ensureSignupBonus } = await import("./coins.server");
      await claimDeviceKeyForProfile(s, found.id, data.deviceKey);
      await s`
        UPDATE profiles
        SET phone_verified_at = now(), mobile = ${mobile}
        WHERE id = ${found.id}
      `;
      await ensureSignupBonus(s, found.unique_id);
      try {
        const { recordProfileOpen } = await import("./activity-retention.server");
        await recordProfileOpen(s, found.unique_id);
      } catch {
        /* non-fatal */
      }
      const rows = (await s`
        SELECT id, device_key, name, mobile, gmail, year, college, role, unique_id, company, experience, branch, department,
               COALESCE(avatar_icon, '') AS avatar_icon, COALESCE(avatar_color, '') AS avatar_color,
               COALESCE(google_sub, '') AS google_sub, created_at
        FROM profiles WHERE id = ${found.id} LIMIT 1
      `) as DbProfile[];
      if (!rows[0]) throw new Error("Could not load profile after sign-in.");
      const { setUserSessionCookie } = await import("./user-session.server");
      setUserSessionCookie(rows[0].unique_id, data.deviceKey);
      return { status: "logged_in", profile: rows[0] };
    }

    return {
      status: "needs_onboarding",
      mobile,
      phoneSession: createPhoneSessionToken(mobile),
    };
  });
