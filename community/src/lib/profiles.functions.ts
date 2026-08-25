import { createServerFn } from "@tanstack/react-start";
import {
  isValidDeviceKey,
  isValidEmail,
  isValidMobile,
  normalizeEmail,
  normalizeMobile,
  rateLimitAuth,
  requireAdmin,
} from "./security.server";
import { isValidUniqueId } from "./profile-ids";

export type DbProfile = {
  id: string;
  device_key: string;
  name: string;
  mobile: string;
  gmail: string;
  year: string | null;
  college: string | null;
  role: "student" | "professional";
  unique_id: string;
  company: string | null;
  experience: string | null;
  branch: string | null;
  department: string | null;
  avatar_icon: string;
  avatar_color: string;
  google_sub: string;
  created_at: string;
};

const rid = (p: string) => `${p}_` + Math.random().toString(36).slice(2, 10);

type SqlClient = ReturnType<ReturnType<typeof import("./db.server").sql>>;

async function db(): Promise<SqlClient> {
  const { sql } = await import("./db.server");
  return sql();
}

async function withDb<T>(fn: (s: SqlClient) => Promise<T>): Promise<T> {
  const { ensureSchema } = await import("./db-ensure.server");
  await ensureSchema();
  return fn(await db());
}

function genUniqueId() {
  // 6-char alphanumeric, unambiguous (no 0/O/1/I)
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let s = "";
  for (let i = 0; i < 6; i++) s += alphabet[Math.floor(Math.random() * alphabet.length)];
  return `SP-${s}`;
}

/** One-time 50-coin signup bonus; safe to call on every login/load. */
async function ensureSignupBonus(s: SqlClient, uniqueId: string) {
  const { ensureSignupBonus: ensure } = await import("./coins.server");
  await ensure(s, uniqueId);
}

/** Unlink other profiles from this device, then attach the account. */
async function claimDeviceKey(s: SqlClient, profileId: string, deviceKey: string) {
  const unlinked = `unlinked_${rid("dev")}`;
  await s`
    UPDATE profiles SET device_key = ${unlinked}
    WHERE device_key = ${deviceKey} AND id <> ${profileId}
  `;
  await s`
    UPDATE profiles SET device_key = ${deviceKey} WHERE id = ${profileId}
  `;
}

async function loadProfileById(s: SqlClient, id: string): Promise<DbProfile | null> {
  const rows = (await s`
    SELECT id, device_key, name, mobile, gmail, year, college, role, unique_id, company, experience, branch, department,
           COALESCE(avatar_icon, '') AS avatar_icon, COALESCE(avatar_color, '') AS avatar_color,
           COALESCE(google_sub, '') AS google_sub, created_at
    FROM profiles WHERE id = ${id} LIMIT 1
  `) as DbProfile[];
  return rows[0] ?? null;
}

async function findProfileForGoogle(
  s: SqlClient,
  googleSub: string,
  emailNorm: string,
): Promise<DbProfile | null> {
  const bySub = (await s`
    SELECT id, device_key, name, mobile, gmail, year, college, role, unique_id, company, experience, branch, department,
           COALESCE(avatar_icon, '') AS avatar_icon, COALESCE(avatar_color, '') AS avatar_color,
           COALESCE(google_sub, '') AS google_sub, created_at
    FROM profiles WHERE google_sub = ${googleSub} LIMIT 1
  `) as DbProfile[];
  if (bySub[0]) return bySub[0];

  const byEmail = (await s`
    SELECT id, device_key, name, mobile, gmail, year, college, role, unique_id, company, experience, branch, department,
           COALESCE(avatar_icon, '') AS avatar_icon, COALESCE(avatar_color, '') AS avatar_color,
           COALESCE(google_sub, '') AS google_sub, created_at
    FROM profiles WHERE lower(gmail) = ${emailNorm} LIMIT 1
  `) as DbProfile[];
  return byEmail[0] ?? null;
}

export type CreateProfileResult =
  | { status: "created"; profile: DbProfile }
  | { status: "existing" };

export type GoogleAuthResult =
  | { status: "logged_in"; profile: DbProfile }
  | { status: "needs_onboarding"; gmail: string; name: string; googleSub: string };

export const authWithGoogle = createServerFn({ method: "POST" })
  .inputValidator((d: { deviceKey: string; credential: string }) => {
    if (!isValidDeviceKey(d.deviceKey)) throw new Error("Device key required");
    if (!d.credential?.trim()) throw new Error("Google credential required");
    return d;
  })
  .handler(async ({ data }): Promise<GoogleAuthResult> => {
    rateLimitAuth("google");
    const { verifyGoogleIdToken } = await import("./google-auth.server");

    let claims;
    try {
      claims = await verifyGoogleIdToken(data.credential);
    } catch (e) {
      throw e instanceof Error ? e : new Error("Google sign-in failed");
    }

    const emailNorm = normalizeEmail(claims.email);

    try {
      return await withDb(async (s) => {
        const found = await findProfileForGoogle(s, claims.sub, emailNorm);

        if (found) {
          await claimDeviceKey(s, found.id, data.deviceKey);
          await s`
            UPDATE profiles
            SET google_sub = ${claims.sub}, gmail = ${emailNorm}
            WHERE id = ${found.id}
          `;
          if (!found.name?.trim() && claims.name) {
            await s`UPDATE profiles SET name = ${claims.name} WHERE id = ${found.id}`;
          }
          await ensureSignupBonus(s, found.unique_id);
          try {
            const { recordProfileOpen } = await import("./activity-retention.server");
            await recordProfileOpen(s, found.unique_id);
          } catch {
            /* non-fatal */
          }
          const profile = await loadProfileById(s, found.id);
          if (!profile) throw new Error("Could not load profile after sign-in.");
          const { setUserSessionCookie } = await import("./user-session.server");
          setUserSessionCookie(profile.unique_id, data.deviceKey);
          return { status: "logged_in" as const, profile };
        }

        return {
          status: "needs_onboarding" as const,
          gmail: emailNorm,
          name: claims.name,
          googleSub: claims.sub,
        };
      });
    } catch (e) {
      const msg = e instanceof Error ? e.message : "";
      if (msg.includes("DATABASE_URL")) {
        throw new Error("Server database is not connected. Try again in a minute.");
      }
      throw e instanceof Error ? e : new Error("Google sign-in failed");
    }
  });

export const checkContactExists = createServerFn({ method: "POST" })
  .inputValidator((d: { gmail?: string; mobile?: string }) => d)
  .handler(async ({ data }) => {
    const { sql } = await import("./db.server");
    const { ensureSchema } = await import("./db-ensure.server");
    await ensureSchema();
    const emailNorm = data.gmail ? normalizeEmail(data.gmail) : "";
    const mobileNorm = data.mobile ? normalizeMobile(data.mobile) : "";
    if (emailNorm) {
      const byEmail = (await sql()`
        SELECT 1 FROM profiles WHERE lower(gmail) = ${emailNorm} LIMIT 1
      `) as unknown[];
      if (byEmail.length) return { exists: true as const };
    }
    if (mobileNorm) {
      const byMobile = (await sql()`
        SELECT 1 FROM profiles WHERE mobile = ${mobileNorm} LIMIT 1
      `) as unknown[];
      if (byMobile.length) return { exists: true as const };
    }
    return { exists: false as const };
  });

export const getProfileByDevice = createServerFn({ method: "POST" })
  .inputValidator((d: { deviceKey: string; uniqueId?: string; gmail?: string; mobile?: string }) => {
    if (!isValidDeviceKey(d.deviceKey)) throw new Error("Invalid device key");
    const uniqueId = d.uniqueId?.trim().toUpperCase();
    const gmail = d.gmail?.trim();
    const mobile = d.mobile?.trim();
    return {
      deviceKey: d.deviceKey,
      uniqueId: uniqueId || undefined,
      gmail: gmail || undefined,
      mobile: mobile || undefined,
    };
  })
  .handler(async ({ data }) => {
    const { getDb } = await import("./db-access.server");
    const { resolveProfileForDevice } = await import("./profile-auth.server");
    const s = await getDb();
    if (!s) throw new Error("Database unavailable — try again shortly.");

    const linked = await resolveProfileForDevice(
      s,
      data.deviceKey,
      data.uniqueId,
      data.gmail,
      data.mobile,
    );
    if (!linked) return null;

    const rows = (await s`
      SELECT id, device_key, name, mobile, gmail, year, college, role, unique_id, company, experience, branch, department,
             COALESCE(avatar_icon, '') AS avatar_icon, COALESCE(avatar_color, '') AS avatar_color,
             COALESCE(google_sub, '') AS google_sub, created_at
      FROM profiles
      WHERE unique_id = ${linked.unique_id}
      LIMIT 1
    `) as DbProfile[];
    if (rows[0]) {
      await ensureSignupBonus(s, rows[0].unique_id);
      try {
        const { recordProfileOpen } = await import("./activity-retention.server");
        await recordProfileOpen(s, rows[0].unique_id);
      } catch {
        /* non-fatal */
      }
    }
    return rows[0] ?? null;
  });

export const createProfile = createServerFn({ method: "POST" })
  .inputValidator((d: {
    deviceKey: string;
    name: string;
    mobile: string;
    phoneSession?: string;
    gmail?: string;
    googleSub?: string;
    year?: string;
    college?: string;
    role: "student" | "professional";
    company?: string;
    branch?: string;
    department?: string;
    /** Syncpedia ID of the person who invited them (optional). */
    referredBy?: string;
  }) => {
    if (!d.deviceKey || !isValidDeviceKey(d.deviceKey)) throw new Error("Device key required");
    if (!d.name?.trim()) throw new Error("Name required");
    if (!isValidMobile(d.mobile)) throw new Error("Valid mobile required");
    const hasPhone = !!d.phoneSession?.trim();
    const hasGoogle = !!d.googleSub?.trim() && !!d.gmail?.trim();
    if (!hasPhone && !hasGoogle) {
      throw new Error("Verify with WhatsApp OTP or Google first.");
    }
    if (hasGoogle && !isValidEmail(d.gmail!)) throw new Error("Valid email required");
    if (d.gmail?.trim() && !isValidEmail(d.gmail)) throw new Error("Valid email required");
    if (d.role !== "student" && d.role !== "professional") throw new Error("Invalid role");
    if (d.role === "student") {
      if (!d.year?.trim()) throw new Error("Year required");
      if (!d.college?.trim() || d.college.trim().length < 2) throw new Error("College required");
    } else {
      if (!d.company?.trim()) throw new Error("Company required");
    }
    const referredBy = d.referredBy?.trim().toUpperCase() || undefined;
    if (referredBy && !isValidUniqueId(referredBy)) {
      throw new Error("Invalid referral ID. Use a Syncpedia ID like SP-XXXXXX.");
    }
    return { ...d, referredBy };
  })
  .handler(async ({ data }): Promise<CreateProfileResult | DbProfile> => {
    rateLimitAuth("signup");

    return withDb(async (s) => {
    const { normalizeAuthMobile, verifyPhoneSessionToken } = await import("./whatsapp-otp.server");
    let mobileNorm: string;
    let phoneVerified = false;
    if (data.phoneSession?.trim()) {
      mobileNorm = verifyPhoneSessionToken(data.phoneSession, data.mobile);
      phoneVerified = true;
    } else {
      mobileNorm = normalizeAuthMobile(data.mobile);
    }
    const emailNorm = data.gmail?.trim() ? normalizeEmail(data.gmail) : "";
    const googleSub = data.googleSub?.trim().slice(0, 128) || "";

    // If already onboarded on this device, return existing profile
    const existing = (await s`
      SELECT id, device_key, name, mobile, gmail, year, college, role, unique_id, company, experience, branch, department,
             COALESCE(avatar_icon, '') AS avatar_icon, COALESCE(avatar_color, '') AS avatar_color,
             COALESCE(google_sub, '') AS google_sub, created_at
      FROM profiles WHERE device_key = ${data.deviceKey} LIMIT 1
    `) as DbProfile[];
    if (existing[0]) return existing[0];

    // One account per mobile — don't create duplicates.
    const with91 = mobileNorm.length === 10 ? `91${mobileNorm}` : mobileNorm;
    const byMobile = (await s`
      SELECT id FROM profiles WHERE mobile = ${mobileNorm} OR mobile = ${with91} LIMIT 1
    `) as { id: string }[];
    if (byMobile[0]) {
      return { status: "existing" };
    }

    if (emailNorm) {
      const byEmail = (await s`
        SELECT id FROM profiles WHERE lower(gmail) = ${emailNorm} LIMIT 1
      `) as { id: string }[];
      if (byEmail[0]) {
        return { status: "existing" };
      }
    }

    const id = rid("usr");
    // Every profile gets a unique id, regardless of role
    let uniqueId: string | null = null;
    for (let i = 0; i < 10; i++) {
      const candidate = genUniqueId();
      const hit = (await s`SELECT 1 FROM profiles WHERE unique_id = ${candidate} LIMIT 1`) as unknown[];
      if (hit.length === 0) {
        uniqueId = candidate;
        break;
      }
    }
    if (!uniqueId) throw new Error("Could not allocate unique id, please retry");

    const isPro = data.role === "professional";
    const company = isPro ? data.company!.trim().slice(0, 120) : null;
    const experience = null;
    const year = isPro ? null : data.year!.trim().slice(0, 20);
    const college = isPro ? null : data.college!.trim().slice(0, 120);
    const branch = isPro ? null : (data.branch?.trim().slice(0, 40) || null);
    const department = isPro ? null : (data.department?.trim().slice(0, 80) || null);

    await s`
      INSERT INTO profiles (id, device_key, name, mobile, gmail, year, college, role, unique_id, company, experience, branch, department, google_sub, phone_verified_at)
      VALUES (
        ${id}, ${data.deviceKey},
        ${data.name.trim().slice(0, 80)},
        ${mobileNorm},
        ${emailNorm},
        ${year},
        ${college},
        ${data.role},
        ${uniqueId},
        ${company},
        ${experience},
        ${branch},
        ${department},
        ${googleSub || null},
        ${phoneVerified ? new Date().toISOString() : null}
      )
    `;

    // One-time signup bonus: 50 coins per account (enforced by coin_ledger PK).
    await ensureSignupBonus(s, uniqueId);
    try {
      const { recordProfileOpen } = await import("./activity-retention.server");
      await recordProfileOpen(s, uniqueId);
    } catch {
      /* non-fatal */
    }

    // Referral: both members get +50 when a valid Syncpedia ID was provided.
    if (data.referredBy) {
      try {
        await s`ALTER TABLE profiles ADD COLUMN IF NOT EXISTS referred_by text DEFAULT ''`;
      } catch {
        /* ignore */
      }
      const { applyReferralBonus } = await import("./coins.server");
      await applyReferralBonus(s, uniqueId, data.referredBy, { mobile: mobileNorm });
    }

    const rows = (await s`
      SELECT id, device_key, name, mobile, gmail, year, college, role, unique_id, company, experience, branch, department,
             COALESCE(avatar_icon, '') AS avatar_icon, COALESCE(avatar_color, '') AS avatar_color,
             COALESCE(google_sub, '') AS google_sub, created_at
      FROM profiles WHERE id = ${id} LIMIT 1
    `) as DbProfile[];
    const created = rows[0]!;
    const { setUserSessionCookie } = await import("./user-session.server");
    setUserSessionCookie(created.unique_id, data.deviceKey);

    try {
      const { trackCommunityMetaRegistration } = await import("./meta-capi.server");
      trackCommunityMetaRegistration({
        uniqueId: created.unique_id,
        email: emailNorm || undefined,
        phone: mobileNorm,
      });
    } catch {
      /* optional */
    }

    return { status: "created", profile: created };
    });
  });

/** @deprecated Prefer verifyWhatsAppOtp — kept for legacy clients. */
export const loginProfile = createServerFn({ method: "POST" })
  .inputValidator((d: { deviceKey: string; mobile: string; phoneSession?: string; gmail?: string }) => {
    if (!isValidDeviceKey(d.deviceKey)) throw new Error("Device key required");
    if (!isValidMobile(d.mobile)) throw new Error("Valid mobile required");
    return d;
  })
  .handler(async ({ data }) => {
    rateLimitAuth("login");

    return withDb(async (s) => {
    const { verifyPhoneSessionToken } = await import("./whatsapp-otp.server");
    if (!data.phoneSession?.trim()) {
      throw new Error("Sign in with WhatsApp OTP instead.");
    }
    const mobileNorm = verifyPhoneSessionToken(data.phoneSession, data.mobile);
    const with91 = mobileNorm.length === 10 ? `91${mobileNorm}` : mobileNorm;

    const rows = (await s`
      SELECT id, device_key, name, mobile, gmail, year, college, role, unique_id, company, experience, branch, department,
             COALESCE(avatar_icon, '') AS avatar_icon, COALESCE(avatar_color, '') AS avatar_color,
             COALESCE(google_sub, '') AS google_sub, created_at
      FROM profiles
      WHERE mobile = ${mobileNorm} OR mobile = ${with91}
      LIMIT 1
    `) as DbProfile[];
    if (!rows[0]) {
      throw new Error("No account for this number. Continue to create one.");
    }

    await claimDeviceKey(s, rows[0].id, data.deviceKey);
    await s`
      UPDATE profiles SET mobile = ${mobileNorm}, phone_verified_at = now()
      WHERE id = ${rows[0].id}
    `;
    await ensureSignupBonus(s, rows[0].unique_id);
    try {
      const { recordProfileOpen } = await import("./activity-retention.server");
      await recordProfileOpen(s, rows[0].unique_id);
    } catch {
      /* non-fatal */
    }
    const profile = await loadProfileById(s, rows[0].id);
    if (!profile) throw new Error("Could not load profile after sign-in.");
    const { setUserSessionCookie } = await import("./user-session.server");
    setUserSessionCookie(profile.unique_id, data.deviceKey);
    return profile;
    });
  });

/** Re-link this device to a profile the user already had on this browser (fixes refresh logouts). */
export const resumeProfileSession = createServerFn({ method: "POST" })
  .inputValidator((d: { deviceKey: string; uniqueId?: string; gmail?: string; mobile?: string }) => {
    if (!isValidDeviceKey(d.deviceKey)) throw new Error("Device key required");
    const uniqueId = String(d.uniqueId ?? "").trim().toUpperCase();
    const gmail = String(d.gmail ?? "").trim();
    const mobile = String(d.mobile ?? "").trim();
    if (!uniqueId && !gmail && !mobile) throw new Error("Profile hint required");
    if (uniqueId && !isValidUniqueId(uniqueId)) throw new Error("Invalid profile id");
    return {
      deviceKey: d.deviceKey,
      uniqueId: uniqueId || undefined,
      gmail: gmail || undefined,
      mobile: mobile || undefined,
    };
  })
  .handler(async ({ data }) => {
    const { rateLimit } = await import("./security.server");
    rateLimit(`resume-session:${data.deviceKey}`, 24, 60_000);

    return withDb(async (s) => {
    const { resolveProfileForDevice } = await import("./profile-auth.server");

    const linked = await resolveProfileForDevice(
      s,
      data.deviceKey,
      data.uniqueId,
      data.gmail,
      data.mobile,
    );
    if (!linked) return null;

    const idRows = (await s`
      SELECT id FROM profiles WHERE unique_id = ${linked.unique_id} LIMIT 1
    `) as { id: string }[];
    const profile = idRows[0] ? await loadProfileById(s, idRows[0].id) : null;
    if (profile) {
      await ensureSignupBonus(s, profile.unique_id);
      try {
        const { recordProfileOpen } = await import("./activity-retention.server");
        await recordProfileOpen(s, profile.unique_id);
      } catch {
        /* non-fatal */
      }
      const { setUserSessionCookie } = await import("./user-session.server");
      setUserSessionCookie(profile.unique_id, data.deviceKey);
    }
    return profile;
    });
  });

/** Attach this device to the account for a verified Gmail (cross-device sign-in). */
export const relinkProfileByGmail = createServerFn({ method: "POST" })
  .inputValidator((d: { deviceKey: string; gmail: string; googleSub?: string }) => {
    if (!isValidDeviceKey(d.deviceKey)) throw new Error("Device key required");
    if (!isValidEmail(d.gmail)) throw new Error("Valid email required");
    return { deviceKey: d.deviceKey, gmail: d.gmail, googleSub: d.googleSub };
  })
  .handler(async ({ data }) => {
    rateLimitAuth("relink-gmail");

    return withDb(async (s) => {
    const { resolveProfileForDevice } = await import("./profile-auth.server");

    const emailNorm = normalizeEmail(data.gmail);
    const linked = await resolveProfileForDevice(s, data.deviceKey, undefined, emailNorm);
    if (!linked) return null;

    const googleSub = data.googleSub?.trim().slice(0, 128);
    if (googleSub) {
      await s`
        UPDATE profiles SET google_sub = ${googleSub}, gmail = ${emailNorm}
        WHERE unique_id = ${linked.unique_id}
      `;
    }

    const idRows = (await s`
      SELECT id FROM profiles WHERE unique_id = ${linked.unique_id} LIMIT 1
    `) as { id: string }[];
    const profile = idRows[0] ? await loadProfileById(s, idRows[0].id) : null;
    if (profile) await ensureSignupBonus(s, profile.unique_id);
    return profile;
    });
  });

/** Sign out on this device — unlinks device_key so auto-login cannot restore the session. */
export const logoutDevice = createServerFn({ method: "POST" })
  .inputValidator((d: { deviceKey: string }) => {
    if (!isValidDeviceKey(d.deviceKey)) throw new Error("Device key required");
    return d;
  })
  .handler(async ({ data }) => {
    const { sql } = await import("./db.server");
    const { ensureSchema } = await import("./db-ensure.server");
    await ensureSchema();
    const unlinked = `unlinked_${rid("dev")}`;
    await sql()`
      UPDATE profiles SET device_key = ${unlinked}
      WHERE device_key = ${data.deviceKey}
    `;
    return { ok: true as const };
  });

export const listProfiles = createServerFn({ method: "GET" }).handler(async () => {
  await requireAdmin();
  const { sql } = await import("./db.server");
  const rows = (await sql()`
    SELECT id, device_key, name, mobile, gmail, year, college, role, unique_id, company, experience, branch, department,
           COALESCE(avatar_icon, '') AS avatar_icon, COALESCE(avatar_color, '') AS avatar_color, created_at
    FROM profiles ORDER BY created_at DESC
  `) as DbProfile[];
  return rows;
});

export type AdminAnalytics = {
  totals: {
    profiles: number;
    students: number;
    professionals: number;
    questions: number;
    comments: number;
    signups24h: number;
    signups7d: number;
    posts24h: number;
  };
  signupsByDay: { day: string; students: number; professionals: number }[];
  postsByDay: { day: string; posts: number }[];
  byBranch: { key: string; c: number }[];
  byYear: { key: string; c: number }[];
  byCollege: { key: string; c: number }[];
  recent: { unique_id: string; name: string; role: string; created_at: string }[];
};

export const adminAnalytics = createServerFn({ method: "GET" }).handler(
  async (): Promise<AdminAnalytics> => {
    await requireAdmin();
    const { sql } = await import("./db.server");
    const [tot] = (await sql()`
      SELECT
        count(*)::int AS profiles,
        count(*) FILTER (WHERE role='student')::int AS students,
        count(*) FILTER (WHERE role='professional')::int AS professionals,
        count(*) FILTER (WHERE created_at > now() - interval '24 hours')::int AS signups24h,
        count(*) FILTER (WHERE created_at > now() - interval '7 days')::int AS signups7d
      FROM profiles
    `) as { profiles: number; students: number; professionals: number; signups24h: number; signups7d: number }[];
    const [q] = (await sql()`SELECT count(*)::int AS c FROM questions`) as { c: number }[];
    const [c] = (await sql()`SELECT count(*)::int AS c FROM comments`) as { c: number }[];
    const [p24] = (await sql()`SELECT count(*)::int AS c FROM questions WHERE created_at > now() - interval '24 hours'`) as { c: number }[];

    const signupsByDay = (await sql()`
      SELECT to_char(date_trunc('day', created_at), 'Mon DD') AS day,
        count(*) FILTER (WHERE role='student')::int AS students,
        count(*) FILTER (WHERE role='professional')::int AS professionals
      FROM profiles
      WHERE created_at > now() - interval '30 days'
      GROUP BY date_trunc('day', created_at)
      ORDER BY date_trunc('day', created_at)
    `) as { day: string; students: number; professionals: number }[];

    const postsByDay = (await sql()`
      SELECT to_char(date_trunc('day', created_at), 'Mon DD') AS day,
        count(*)::int AS posts
      FROM questions
      WHERE created_at > now() - interval '30 days'
      GROUP BY date_trunc('day', created_at)
      ORDER BY date_trunc('day', created_at)
    `) as { day: string; posts: number }[];

    const byBranch = (await sql()`
      SELECT COALESCE(NULLIF(branch,''), 'Unspecified') AS key, count(*)::int AS c
      FROM profiles WHERE role='student'
      GROUP BY key ORDER BY c DESC LIMIT 12
    `) as { key: string; c: number }[];

    const byYear = (await sql()`
      SELECT COALESCE(NULLIF(year,''), 'Unspecified') AS key, count(*)::int AS c
      FROM profiles WHERE role='student'
      GROUP BY key ORDER BY c DESC
    `) as { key: string; c: number }[];

    const byCollege = (await sql()`
      SELECT COALESCE(NULLIF(college,''), 'Unspecified') AS key, count(*)::int AS c
      FROM profiles WHERE role='student'
      GROUP BY key ORDER BY c DESC LIMIT 10
    `) as { key: string; c: number }[];

    const recent = (await sql()`
      SELECT unique_id, name, role, created_at
      FROM profiles ORDER BY created_at DESC LIMIT 12
    `) as { unique_id: string; name: string; role: string; created_at: string }[];

    return {
      totals: {
        profiles: tot.profiles,
        students: tot.students,
        professionals: tot.professionals,
        questions: q.c,
        comments: c.c,
        signups24h: tot.signups24h,
        signups7d: tot.signups7d,
        posts24h: p24.c,
      },
      signupsByDay,
      postsByDay,
      byBranch,
      byYear,
      byCollege,
      recent,
    };
  }
);

export const checkUniqueIdAvailable = createServerFn({ method: "POST" })
  .inputValidator((d: { uniqueId: string; deviceKey: string }) => d)
  .handler(async ({ data }) => {
    if (!/^SP-26[A-Z0-9]{6}$/.test(data.uniqueId)) {
      return { available: false, reason: "format" as const };
    }
    const { sql } = await import("./db.server");
    const rows = (await sql()`
      SELECT device_key FROM profiles WHERE unique_id = ${data.uniqueId} LIMIT 1
    `) as { device_key: string }[];
    if (rows.length === 0) return { available: true, reason: null };
    if (rows[0].device_key === data.deviceKey)
      return { available: true, reason: "self" as const };
    return { available: false, reason: "taken" as const };
  });

export const updateUniqueId = createServerFn({ method: "POST" })
  .inputValidator((d: { deviceKey: string; uniqueId: string }) => {
    if (!d.deviceKey) throw new Error("Device key required");
    if (!/^SP-26[A-Z0-9]{6}$/.test(d.uniqueId))
      throw new Error("ID must be SP-26 followed by 6 letters or digits");
    return d;
  })
  .handler(async ({ data }) => {
    const { sql } = await import("./db.server");
    const { ensureSchema } = await import("./db-ensure.server");
    await ensureSchema();

    const current = (await sql()`
      SELECT unique_id FROM profiles WHERE device_key = ${data.deviceKey} LIMIT 1
    `) as { unique_id: string }[];
    const oldId = current[0]?.unique_id;
    if (!oldId) throw new Error("Profile not found");

    const taken = (await sql()`
      SELECT device_key FROM profiles WHERE unique_id = ${data.uniqueId} LIMIT 1
    `) as { device_key: string }[];
    if (taken[0] && taken[0].device_key !== data.deviceKey) {
      throw new Error("This ID is already used. Try a different one.");
    }

    if (oldId !== data.uniqueId) {
      const { getDb } = await import("./db-access.server");
      const { migrateUserWalletId } = await import("./coins.server");
      const s = await getDb();
      if (s) await migrateUserWalletId(s, oldId, data.uniqueId);
    }

    await sql()`
      UPDATE profiles SET unique_id = ${data.uniqueId} WHERE device_key = ${data.deviceKey}
    `;
    const rows = (await sql()`
      SELECT id, device_key, name, mobile, gmail, year, college, role, unique_id, company, experience, branch, department,
             COALESCE(avatar_icon, '') AS avatar_icon, COALESCE(avatar_color, '') AS avatar_color, created_at
      FROM profiles WHERE device_key = ${data.deviceKey} LIMIT 1
    `) as DbProfile[];
    return rows[0]!;
  });

const AVATAR_ICON_RE = /^[a-z]+-\d+$/;

export const updateAvatarPreferences = createServerFn({ method: "POST" })
  .inputValidator((d: { deviceKey: string; icon: string; color: string }) => {
    if (!isValidDeviceKey(d.deviceKey)) throw new Error("Device key required");
    if (!d.color.startsWith("#") || d.color.length < 4) throw new Error("Invalid color");
    if (!AVATAR_ICON_RE.test(d.icon)) throw new Error("Invalid avatar");
    return d;
  })
  .handler(async ({ data }) => {
    const { sql } = await import("./db.server");
    const { ensureSchema } = await import("./db-ensure.server");
    await ensureSchema();
    await sql()`
      UPDATE profiles
      SET avatar_icon = ${data.icon.slice(0, 20)}, avatar_color = ${data.color.slice(0, 20)}
      WHERE device_key = ${data.deviceKey}
    `;
    const rows = (await sql()`
      SELECT id, device_key, name, mobile, gmail, year, college, role, unique_id, company, experience, branch, department,
             COALESCE(avatar_icon, '') AS avatar_icon, COALESCE(avatar_color, '') AS avatar_color, created_at
      FROM profiles WHERE device_key = ${data.deviceKey} LIMIT 1
    `) as DbProfile[];
    if (!rows[0]) throw new Error("Profile not found");
    return rows[0];
  });

export const updateStudentCollege = createServerFn({ method: "POST" })
  .inputValidator((d: { deviceKey: string; college: string }) => {
    if (!isValidDeviceKey(d.deviceKey)) throw new Error("Device key required");
    const college = String(d.college || "").trim();
    if (college.length < 2) throw new Error("College required");
    return { deviceKey: d.deviceKey, college: college.slice(0, 120) };
  })
  .handler(async ({ data }) => {
    const { sql } = await import("./db.server");
    const { ensureSchema } = await import("./db-ensure.server");
    await ensureSchema();
    const existing = (await sql()`
      SELECT id, role FROM profiles WHERE device_key = ${data.deviceKey} LIMIT 1
    `) as { id: string; role: string }[];
    if (!existing[0]) throw new Error("Profile not found");
    if (existing[0].role !== "student") throw new Error("College is only for students");
    await sql()`
      UPDATE profiles SET college = ${data.college} WHERE device_key = ${data.deviceKey}
    `;
    const rows = (await sql()`
      SELECT id, device_key, name, mobile, gmail, year, college, role, unique_id, company, experience, branch, department,
             COALESCE(avatar_icon, '') AS avatar_icon, COALESCE(avatar_color, '') AS avatar_color, created_at
      FROM profiles WHERE device_key = ${data.deviceKey} LIMIT 1
    `) as DbProfile[];
    if (!rows[0]) throw new Error("Profile not found");
    return rows[0];
  });

export const getPublicAvatar = createServerFn({ method: "GET" })
  .inputValidator((d: { uniqueId: string }) => {
    if (!d.uniqueId?.trim()) throw new Error("uniqueId required");
    return { uniqueId: d.uniqueId.trim().slice(0, 24) };
  })
  .handler(async ({ data }) => {
    const { sql } = await import("./db.server");
    const { ensureSchema } = await import("./db-ensure.server");
    await ensureSchema();
    const rows = (await sql()`
      SELECT COALESCE(avatar_icon, '') AS avatar_icon, COALESCE(avatar_color, '') AS avatar_color
      FROM profiles WHERE unique_id = ${data.uniqueId} LIMIT 1
    `) as { avatar_icon: string; avatar_color: string }[];
    return rows[0] ?? { avatar_icon: "", avatar_color: "" };
  });