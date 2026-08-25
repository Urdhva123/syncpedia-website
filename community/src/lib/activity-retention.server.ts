type Sql = ReturnType<typeof import("./db.server").sql>;

const IST = "Asia/Kolkata";
const OPEN_DAYS_REQUIRED = 3;
const NEW_USER_WINDOW_DAYS = 7;
const VIRTUAL_ID = /^SP-HYD\d+$/i;

export function todayIstDate(): string {
  return new Date().toLocaleDateString("en-CA", { timeZone: IST });
}

export async function ensureActivityRetentionSchema(s: Sql) {
  await s`
    CREATE TABLE IF NOT EXISTS profile_open_days (
      unique_id text NOT NULL,
      open_date date NOT NULL,
      PRIMARY KEY (unique_id, open_date)
    )
  `;
  // Existing accounts are grandfathered (no 3-day rule). New signups default to false.
  await s`ALTER TABLE profiles ADD COLUMN IF NOT EXISTS activity_rule_done boolean NOT NULL DEFAULT true`;
  await s`ALTER TABLE profiles ALTER COLUMN activity_rule_done SET DEFAULT false`;
}

/** Count this login/open as today (IST). After 3 distinct days, the rule no longer applies. */
export async function recordProfileOpen(s: Sql, uniqueIdRaw: string | null | undefined) {
  const uniqueId = String(uniqueIdRaw || "").trim().toUpperCase();
  if (!uniqueId || VIRTUAL_ID.test(uniqueId)) return;
  try {
    await ensureActivityRetentionSchema(s);
    const day = todayIstDate();
    await s`
      INSERT INTO profile_open_days (unique_id, open_date)
      VALUES (${uniqueId}, ${day}::date)
      ON CONFLICT (unique_id, open_date) DO NOTHING
    `;
    const rows = (await s`
      SELECT COUNT(*)::int AS c FROM profile_open_days WHERE unique_id = ${uniqueId}
    `) as { c: number }[];
    if ((rows[0]?.c ?? 0) >= OPEN_DAYS_REQUIRED) {
      await s`
        UPDATE profiles SET activity_rule_done = true
        WHERE upper(trim(unique_id)) = ${uniqueId}
      `;
    }
  } catch (e) {
    console.error("[activity-retention] record open failed:", e instanceof Error ? e.message : e);
  }
}

async function trySql(s: Sql, label: string, fn: () => Promise<unknown>) {
  try {
    await fn();
  } catch (e) {
    console.error(`[activity-retention] ${label}:`, e instanceof Error ? e.message : e);
  }
}

/** Permanently remove a member and every related row. */
export async function wipeAccountEverywhere(
  s: Sql,
  profile: { unique_id: string; device_key?: string | null; mobile?: string | null; gmail?: string | null },
) {
  const uid = String(profile.unique_id || "").trim().toUpperCase();
  if (!uid || VIRTUAL_ID.test(uid)) return;
  const deviceKey = String(profile.device_key || "").trim();
  const mobile = String(profile.mobile || "").trim();
  const gmail = String(profile.gmail || "").trim().toLowerCase();

  const posts = (await s`
    SELECT id FROM questions WHERE upper(trim(unique_id)) = ${uid}
  `) as { id: string }[];
  const postIds = posts.map((p) => p.id);

  if (postIds.length) {
    await trySql(s, "comments-on-posts", () => s`DELETE FROM post_comments WHERE post_id = ANY(${postIds})`);
    await trySql(s, "votes-on-posts", () => s`DELETE FROM post_votes WHERE post_id = ANY(${postIds})`);
    await trySql(s, "reply-reads-on-posts", () => s`DELETE FROM post_reply_reads WHERE post_id = ANY(${postIds})`);
    await trySql(s, "questions", () => s`DELETE FROM questions WHERE id = ANY(${postIds})`);
  }

  await trySql(s, "own-comments", () => s`DELETE FROM post_comments WHERE upper(trim(unique_id)) = ${uid}`);
  await trySql(s, "reply-reads", () => s`DELETE FROM post_reply_reads WHERE upper(trim(user_id)) = ${uid}`);
  if (deviceKey) {
    await trySql(s, "post-votes", () => s`DELETE FROM post_votes WHERE device_key = ${deviceKey}`);
  }

  await trySql(s, "follows-out", () => s`DELETE FROM follows WHERE upper(trim(follower_id)) = ${uid}`);
  await trySql(s, "follows-in", () => s`DELETE FROM follows WHERE upper(trim(following_id)) = ${uid}`);
  await trySql(
    s,
    "follow-requests",
    () => s`DELETE FROM follow_requests WHERE upper(trim(requester_id)) = ${uid} OR upper(trim(target_id)) = ${uid}`,
  );

  const threads = (await s`
    SELECT id FROM dm_threads
    WHERE upper(trim(user_a)) = ${uid} OR upper(trim(user_b)) = ${uid}
  `) as { id: string }[];
  const threadIds = threads.map((t) => t.id);
  if (threadIds.length) {
    await trySql(s, "dm-messages", () => s`DELETE FROM dm_messages WHERE thread_id = ANY(${threadIds})`);
    await trySql(s, "dm-threads", () => s`DELETE FROM dm_threads WHERE id = ANY(${threadIds})`);
  }
  await trySql(s, "dm-sent", () => s`DELETE FROM dm_messages WHERE upper(trim(sender_id)) = ${uid}`);

  await trySql(s, "push", () => s`DELETE FROM push_subscriptions WHERE upper(trim(user_id)) = ${uid}`);
  await trySql(s, "quiz", () => s`DELETE FROM quiz_attempts WHERE upper(trim(user_unique_id)) = ${uid}`);
  await trySql(s, "coins", () => s`DELETE FROM coin_ledger WHERE upper(trim(user_unique_id)) = ${uid}`);
  await trySql(s, "engagement", () => s`DELETE FROM user_engagement WHERE upper(trim(user_unique_id)) = ${uid}`);
  await trySql(s, "events", () => s`DELETE FROM event_registrations WHERE upper(trim(user_unique_id)) = ${uid}`);
  await trySql(s, "courses", () => s`DELETE FROM course_enrollments WHERE upper(trim(user_unique_id)) = ${uid}`);
  await trySql(
    s,
    "internships",
    () => s`DELETE FROM internship_applications WHERE upper(trim(coalesce(user_unique_id, ''))) = ${uid}`,
  );
  if (gmail) {
    await trySql(s, "internships-email", () => s`DELETE FROM internship_applications WHERE lower(email) = ${gmail}`);
  }
  if (mobile) {
    await trySql(s, "otp", () => s`DELETE FROM whatsapp_otp_challenges WHERE mobile = ${mobile}`);
  }

  await trySql(s, "open-days", () => s`DELETE FROM profile_open_days WHERE unique_id = ${uid}`);
  await trySql(s, "memberships", () => s`DELETE FROM community_memberships WHERE user_unique_id = ${uid}`);
  await s`DELETE FROM profiles WHERE upper(trim(unique_id)) = ${uid}`;
}

/** New users who did not open on 3 distinct IST days within 7 days are removed completely. */
export async function purgeInactiveNewUsers(s: Sql): Promise<{ scanned: number; deleted: number; ids: string[] }> {
  await ensureActivityRetentionSchema(s);

  const rows = (await s`
    SELECT unique_id, device_key, mobile, gmail
    FROM profiles
    WHERE COALESCE(activity_rule_done, false) = false
      AND created_at <= now() - interval '7 days'
      AND unique_id IS NOT NULL
      AND unique_id <> ''
  `) as { unique_id: string; device_key: string | null; mobile: string | null; gmail: string | null }[];

  const ids: string[] = [];
  for (const row of rows) {
    const uid = String(row.unique_id || "").trim().toUpperCase();
    if (!uid || VIRTUAL_ID.test(uid)) continue;
    const days = (await s`
      SELECT COUNT(*)::int AS c FROM profile_open_days WHERE unique_id = ${uid}
    `) as { c: number }[];
    if ((days[0]?.c ?? 0) >= OPEN_DAYS_REQUIRED) {
      await s`UPDATE profiles SET activity_rule_done = true WHERE upper(trim(unique_id)) = ${uid}`;
      continue;
    }
    await wipeAccountEverywhere(s, row);
    ids.push(uid);
  }
  return { scanned: rows.length, deleted: ids.length, ids };
}
