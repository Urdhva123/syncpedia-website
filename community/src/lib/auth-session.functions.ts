import { createServerFn } from "@tanstack/react-start";
import { isValidDeviceKey } from "./security.server";
import type { DbProfile } from "./profiles.functions";

/**
 * Restore logged-in profile from HttpOnly session cookie (survives browser close).
 * Also re-links device key when the browser still has a local device key.
 */
export const restoreUserSession = createServerFn({ method: "GET" }).handler(
  async (): Promise<DbProfile | null> => {
    const {
      readUserSessionCookie,
      verifyUserSessionToken,
      setUserSessionCookie,
    } = await import("./user-session.server");

    const raw = readUserSessionCookie();
    if (!raw) return null;
    const sess = verifyUserSessionToken(raw);
    if (!sess) return null;

    const { ensureSchema } = await import("./db-ensure.server");
    const { sql } = await import("./db.server");
    await ensureSchema();
    const s = sql();

    const rows = (await s`
      SELECT id, device_key, name, mobile, gmail, year, college, role, unique_id, company, experience, branch, department,
             COALESCE(avatar_icon, '') AS avatar_icon, COALESCE(avatar_color, '') AS avatar_color,
             COALESCE(google_sub, '') AS google_sub, created_at
      FROM profiles
      WHERE unique_id = ${sess.uniqueId}
      LIMIT 1
    `) as DbProfile[];

    const profile = rows[0];
    if (!profile) {
      const { clearUserSessionCookie } = await import("./user-session.server");
      clearUserSessionCookie();
      return null;
    }

    // Keep cookie fresh + ensure device key stays linked
    try {
      const { claimDeviceKeyForProfile } = await import("./profile-auth.server");
      if (isValidDeviceKey(sess.deviceKey)) {
        await claimDeviceKeyForProfile(s, profile.id, sess.deviceKey);
      }
      setUserSessionCookie(profile.unique_id, sess.deviceKey);
    } catch {
      /* non-fatal */
    }

    try {
      const { recordProfileOpen } = await import("./activity-retention.server");
      await recordProfileOpen(s, profile.unique_id);
    } catch {
      /* non-fatal */
    }

    return profile;
  },
);

export const logoutUserSession = createServerFn({ method: "POST" }).handler(async () => {
  const { clearUserSessionCookie } = await import("./user-session.server");
  clearUserSessionCookie();
  return { ok: true as const };
});
