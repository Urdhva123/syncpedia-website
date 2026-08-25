type Sql = NonNullable<Awaited<ReturnType<typeof import("./db-access.server").getDb>>>;

export function normCoinUid(u: string) {
  return String(u || "").trim().toUpperCase();
}

function referralMobileKey(mobile: string): string {
  let d = String(mobile || "").replace(/\D/g, "");
  if (d.startsWith("00")) d = d.slice(2);
  if (d.startsWith("0")) d = d.slice(1);
  if (d.startsWith("91") && d.length === 12) d = d.slice(2);
  return d.slice(-10);
}

export async function ensureReferralClaimsSchema(s: Sql, backfill = false) {
  await s`
    CREATE TABLE IF NOT EXISTS referral_claims (
      mobile_key text PRIMARY KEY,
      unique_id text NOT NULL,
      referrer_id text NOT NULL DEFAULT '',
      created_at timestamptz DEFAULT now()
    )
  `;
  if (!backfill) return;
  const rows = (await s`
    SELECT unique_id, mobile, COALESCE(referred_by, '') AS referred_by
    FROM profiles
    WHERE COALESCE(referred_by, '') <> ''
      AND COALESCE(mobile, '') <> ''
  `) as { unique_id: string; mobile: string; referred_by: string }[];
  for (const row of rows) {
    const key = referralMobileKey(row.mobile);
    if (key.length < 10) continue;
    await s`
      INSERT INTO referral_claims (mobile_key, unique_id, referrer_id)
      VALUES (${key}, ${normCoinUid(row.unique_id)}, ${normCoinUid(row.referred_by)})
      ON CONFLICT (mobile_key) DO NOTHING
    `;
  }
}

/** One-time signup bonus; safe to call on every balance load. */
export async function ensureSignupBonus(s: Sql, uid: string) {
  const id = normCoinUid(uid);
  if (!id) return;
  const { SIGNUP_BONUS_COINS } = await import("./coin-rewards");
  await s`
    INSERT INTO coin_ledger (user_unique_id, action_key, amount)
    VALUES (${id}, 'signup', ${Math.max(0, Math.floor(SIGNUP_BONUS_COINS))})
    ON CONFLICT (user_unique_id, action_key) DO NOTHING
  `;
}

/**
 * When B joins with A's Syncpedia ID as referral:
 * - A gets +50 (once per invitee)
 * - B gets +50 (once ever, on top of signup bonus)
 * One mobile number can claim a referral only once — even if the account is later deleted.
 */
export async function applyReferralBonus(
  s: Sql,
  newUniqueId: string,
  referredByRaw: string | undefined | null,
  identity?: { mobile?: string | null },
): Promise<{ applied: boolean; referrer?: string }> {
  const invitee = normCoinUid(newUniqueId);
  const referrer = normCoinUid(String(referredByRaw || ""));
  if (!invitee || !referrer || invitee === referrer) return { applied: false };
  const { isValidUniqueId } = await import("./profile-ids");
  if (!isValidUniqueId(referrer)) return { applied: false };

  const mobileKey = referralMobileKey(identity?.mobile || "");
  if (mobileKey.length < 10) return { applied: false };

  await ensureReferralClaimsSchema(s);

  const already = (await s`
    SELECT mobile_key FROM referral_claims WHERE mobile_key = ${mobileKey} LIMIT 1
  `) as { mobile_key: string }[];
  if (already[0]) return { applied: false };

  const found = (await s`
    SELECT unique_id FROM profiles
    WHERE upper(trim(unique_id)) = ${referrer}
    LIMIT 1
  `) as { unique_id: string }[];
  const refUid = normCoinUid(found[0]?.unique_id || "");
  if (!refUid || refUid === invitee) return { applied: false };

  try {
    await s`ALTER TABLE profiles ADD COLUMN IF NOT EXISTS referred_by text DEFAULT ''`;
  } catch {
    /* ignore */
  }

  const claimed = (await s`
    INSERT INTO referral_claims (mobile_key, unique_id, referrer_id)
    VALUES (${mobileKey}, ${invitee}, ${refUid})
    ON CONFLICT (mobile_key) DO NOTHING
    RETURNING mobile_key
  `) as { mobile_key: string }[];
  if (!claimed[0]) return { applied: false, referrer: refUid };

  await s`
    UPDATE profiles
    SET referred_by = ${refUid}
    WHERE unique_id = ${invitee}
      AND (referred_by IS NULL OR referred_by = '')
  `;

  const { REFERRAL_BONUS_COINS } = await import("./coin-rewards");
  const { creditOnceCoin } = await import("./engagement.server");
  const amount = Math.max(0, Math.floor(REFERRAL_BONUS_COINS));
  if (amount <= 0) return { applied: false, referrer: refUid };

  await creditOnceCoin(s, refUid, `referral:invitee:${invitee}`, amount);
  await creditOnceCoin(s, invitee, "referral:joined", amount);
  return { applied: true, referrer: refUid };
}

export async function getCoinBalanceForUser(s: Sql, uid: string): Promise<number> {
  const id = normCoinUid(uid);
  if (!id) return 0;
  await ensureSignupBonus(s, id);
  const rows = (await s`
    SELECT COALESCE(SUM(amount), 0)::int AS balance
    FROM coin_ledger WHERE user_unique_id = ${id}
  `) as { balance: number }[];
  return rows[0]?.balance ?? 0;
}

/** Move wallet + engagement rows when a member picks a custom SP-26 id. */
export async function migrateUserWalletId(s: Sql, oldUid: string, newUid: string) {
  const oldId = normCoinUid(oldUid);
  const newId = normCoinUid(newUid);
  if (!oldId || !newId || oldId === newId) return;

  await s`
    UPDATE coin_ledger SET user_unique_id = ${newId}
    WHERE user_unique_id = ${oldId}
  `;

  await s`
    INSERT INTO user_engagement (user_unique_id, current_streak, longest_streak, last_check_in, total_xp)
    SELECT ${newId}, current_streak, longest_streak, last_check_in, total_xp
    FROM user_engagement WHERE user_unique_id = ${oldId}
    ON CONFLICT (user_unique_id) DO UPDATE SET
      current_streak = GREATEST(user_engagement.current_streak, EXCLUDED.current_streak),
      longest_streak = GREATEST(user_engagement.longest_streak, EXCLUDED.longest_streak),
      total_xp = GREATEST(user_engagement.total_xp, EXCLUDED.total_xp),
      last_check_in = COALESCE(user_engagement.last_check_in, EXCLUDED.last_check_in),
      updated_at = now()
  `;
  await s`DELETE FROM user_engagement WHERE user_unique_id = ${oldId}`;

  await s`UPDATE quiz_attempts SET user_unique_id = ${newId} WHERE user_unique_id = ${oldId}`;
  await s`UPDATE questions SET unique_id = ${newId} WHERE unique_id = ${oldId}`;
  await s`UPDATE event_registrations SET user_unique_id = ${newId} WHERE user_unique_id = ${oldId}`;
  await s`UPDATE course_enrollments SET user_unique_id = ${newId} WHERE user_unique_id = ${oldId}`;
}
