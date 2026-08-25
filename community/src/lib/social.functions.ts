import { createServerFn } from "@tanstack/react-start";
import { isDemoThreadId } from "./demo-data";
import { QUIZ_BANK_LIST, quizMetaFromBank } from "./quiz-bank";

const rid = (p: string) => `${p}_` + Math.random().toString(36).slice(2, 10);

async function db() {
  const { requireDb } = await import("./db-access.server");
  return requireDb();
}

function clean(id: string) {
  return id.trim().slice(0, 32);
}

async function actorFromDevice(deviceKey: string, claimedMeId?: string, rateKey?: string): Promise<string> {
  const { assertActorForDevice } = await import("./profile-auth.server");
  const { rateLimit } = await import("./security.server");
  if (rateKey) rateLimit(rateKey, 40, 60_000);
  return assertActorForDevice(deviceKey, claimedMeId);
}

function requireDeviceKey(deviceKey: string) {
  const key = String(deviceKey ?? "").trim();
  if (!key) throw new Error("Sign in to continue.");
  return key;
}

// ---------------- Follow system ----------------

export type FollowState = "none" | "pending_out" | "pending_in" | "following" | "mutual";

export const getFollowState = createServerFn({ method: "POST" })
  .inputValidator((d: { deviceKey: string; meId?: string; otherId: string }) => {
    requireDeviceKey(d.deviceKey);
    const other = clean(d.otherId).toUpperCase();
    if (!other) throw new Error("Invalid user");
    return { deviceKey: d.deviceKey.trim(), meId: d.meId?.trim(), otherId: other };
  })
  .handler(async ({ data }) => {
    const me = await actorFromDevice(data.deviceKey, data.meId, `follow-state:${data.deviceKey}`);
    const other = data.otherId;
    if (me === other) return { state: "none" as FollowState };
    const s = await db();
    const f = (await s`
      SELECT follower_id, following_id FROM follows
      WHERE (follower_id = ${me} AND following_id = ${other})
         OR (follower_id = ${other} AND following_id = ${me})
    `) as { follower_id: string; following_id: string }[];
    const iFollow = f.some((x) => x.follower_id === me);
    const theyFollow = f.some((x) => x.follower_id === other);
    if (iFollow && theyFollow) return { state: "mutual" as FollowState };
    if (iFollow) return { state: "following" as FollowState };
    const r = (await s`
      SELECT requester_id, status FROM follow_requests
      WHERE status = 'pending' AND (
        (requester_id = ${me} AND target_id = ${other}) OR
        (requester_id = ${other} AND target_id = ${me})
      )
    `) as { requester_id: string }[];
    if (r.some((x) => x.requester_id === me)) return { state: "pending_out" as FollowState };
    if (r.some((x) => x.requester_id === other)) return { state: "pending_in" as FollowState };
    return { state: "none" as FollowState };
  });

export const lookupMemberByUniqueId = createServerFn({ method: "POST" })
  .inputValidator((d: { deviceKey: string; uniqueId: string }) => {
    requireDeviceKey(d.deviceKey);
    const uniqueId = clean(d.uniqueId).toUpperCase().replace(/^@/, "");
    if (!uniqueId) throw new Error("Enter a Syncpedia ID");
    return { deviceKey: d.deviceKey.trim(), uniqueId };
  })
  .handler(async ({ data }) => {
    const { rateLimit } = await import("./security.server");
    rateLimit(`lookup-member:${data.deviceKey}`, 30, 60_000);
    const s = await db();
    const rows = (await s`
      SELECT unique_id
      FROM profiles
      WHERE unique_id = ${data.uniqueId}
      LIMIT 1
    `) as { unique_id: string }[];
    if (!rows[0]) return { found: false as const, uniqueId: data.uniqueId };
    return { found: true as const, uniqueId: rows[0].unique_id };
  });

export const sendFollowRequest = createServerFn({ method: "POST" })
  .inputValidator((d: { deviceKey: string; targetId: string; requesterId?: string }) => {
    requireDeviceKey(d.deviceKey);
    const target = clean(d.targetId).toUpperCase();
    if (!target) throw new Error("Missing id");
    return { deviceKey: d.deviceKey.trim(), targetId: target, requesterId: d.requesterId?.trim() };
  })
  .handler(async ({ data }) => {
    const { rateLimit } = await import("./security.server");
    rateLimit(`follow-send:${data.deviceKey}`, 20, 60_000);
    const me = await actorFromDevice(data.deviceKey, data.requesterId);
    const target = data.targetId;
    if (me === target) throw new Error("Cannot follow yourself");
    const s = await db();
    const exists = (await s`
      SELECT 1 FROM profiles WHERE unique_id = ${target} LIMIT 1
    `) as unknown[];
    if (!exists.length) throw new Error("No member with that ID");
    // If they already requested me → auto-accept both ways
    const incoming = (await s`
      SELECT id FROM follow_requests
      WHERE requester_id = ${target} AND target_id = ${me} AND status = 'pending'
      LIMIT 1
    `) as { id: string }[];
    if (incoming[0]) {
      await s`UPDATE follow_requests SET status = 'accepted' WHERE id = ${incoming[0].id}`;
      await s`INSERT INTO follows (follower_id, following_id) VALUES (${target}, ${me}) ON CONFLICT DO NOTHING`;
      await s`INSERT INTO follows (follower_id, following_id) VALUES (${me}, ${target}) ON CONFLICT DO NOTHING`;
      return { state: "mutual" as FollowState };
    }
    const id = rid("frq");
    await s`
      INSERT INTO follow_requests (id, requester_id, target_id, status)
      VALUES (${id}, ${me}, ${target}, 'pending')
      ON CONFLICT (requester_id, target_id) DO UPDATE SET status = 'pending'
    `;
    return { state: "pending_out" as FollowState };
  });

export const respondFollowRequest = createServerFn({ method: "POST" })
  .inputValidator((d: { deviceKey: string; requesterId: string; accept: boolean; meId?: string }) => {
    requireDeviceKey(d.deviceKey);
    const req = clean(d.requesterId);
    if (!req) throw new Error("Invalid request");
    return { deviceKey: d.deviceKey.trim(), requesterId: req, accept: !!d.accept, meId: d.meId?.trim() };
  })
  .handler(async ({ data }) => {
    const { rateLimit } = await import("./security.server");
    rateLimit(`follow-respond:${data.deviceKey}`, 25, 60_000);
    const me = await actorFromDevice(data.deviceKey, data.meId);
    const req = data.requesterId;
    const s = await db();
    if (data.accept) {
      const updated = (await s`
        UPDATE follow_requests SET status = 'accepted'
        WHERE requester_id = ${req} AND target_id = ${me} AND status = 'pending'
        RETURNING id
      `) as { id: string }[];
      if (!updated.length) {
        throw new Error("No pending request found. It may have already been handled.");
      }
      await s`INSERT INTO follows (follower_id, following_id) VALUES (${req}, ${me}) ON CONFLICT DO NOTHING`;
      await s`INSERT INTO follows (follower_id, following_id) VALUES (${me}, ${req}) ON CONFLICT DO NOTHING`;
    } else {
      const updated = (await s`
        UPDATE follow_requests SET status = 'declined'
        WHERE requester_id = ${req} AND target_id = ${me} AND status = 'pending'
        RETURNING id
      `) as { id: string }[];
      if (!updated.length) {
        throw new Error("No pending request found. It may have already been handled.");
      }
    }
    return { ok: true };
  });

export const listIncomingRequests = createServerFn({ method: "POST" })
  .inputValidator((d: { deviceKey: string; meId?: string }) => {
    requireDeviceKey(d.deviceKey);
    return { deviceKey: d.deviceKey.trim(), meId: d.meId?.trim() };
  })
  .handler(async ({ data }) => {
    const me = await actorFromDevice(data.deviceKey, data.meId, `follow-requests:${data.deviceKey}`);
    const s = await db();
    const rows = (await s`
      SELECT id, requester_id AS "requesterId", created_at AS "createdAt"
      FROM follow_requests
      WHERE target_id = ${me} AND status = 'pending'
      ORDER BY created_at DESC LIMIT 100
    `) as { id: string; requesterId: string; createdAt: string }[];
    return rows;
  });

export const listFollowing = createServerFn({ method: "POST" })
  .inputValidator((d: { deviceKey: string; meId?: string }) => {
    requireDeviceKey(d.deviceKey);
    return { deviceKey: d.deviceKey.trim(), meId: d.meId?.trim() };
  })
  .handler(async ({ data }) => {
    const me = await actorFromDevice(data.deviceKey, data.meId, `follow-list:${data.deviceKey}`);
    const s = await db();
    const rows = (await s`SELECT following_id FROM follows WHERE follower_id = ${me}`) as
      { following_id: string }[];
    return rows.map((r) => r.following_id);
  });

/** Top mutual friends for “Your circle” — ranked by message count (highest connection). */
export const listCircleTop = createServerFn({ method: "POST" })
  .inputValidator((d: { deviceKey: string; meId?: string; limit?: number }) => {
    requireDeviceKey(d.deviceKey);
    const limit = Math.min(8, Math.max(1, Number(d.limit) || 4));
    return { deviceKey: d.deviceKey.trim(), meId: d.meId?.trim(), limit };
  })
  .handler(async ({ data }) => {
    const me = await actorFromDevice(data.deviceKey, data.meId, `circle-top:${data.deviceKey}`);
    const s = await db();
    await ensureDmExtras(s);
    const rows = (await s`
      SELECT
        f1.following_id AS "otherId",
        COALESCE((
          SELECT COUNT(*)::int
          FROM dm_messages m
          JOIN dm_threads t ON t.id = m.thread_id
          WHERE m.deleted_at IS NULL
            AND ((t.user_a = ${me} AND t.user_b = f1.following_id)
              OR (t.user_b = ${me} AND t.user_a = f1.following_id))
        ), 0) AS "messageCount",
        COALESCE((
          SELECT t.last_message_at
          FROM dm_threads t
          WHERE (t.user_a = ${me} AND t.user_b = f1.following_id)
             OR (t.user_b = ${me} AND t.user_a = f1.following_id)
          LIMIT 1
        ), f1.created_at) AS "lastActiveAt"
      FROM follows f1
      INNER JOIN follows f2
        ON f2.follower_id = f1.following_id
       AND f2.following_id = f1.follower_id
      WHERE f1.follower_id = ${me}
      ORDER BY "messageCount" DESC, "lastActiveAt" DESC NULLS LAST
      LIMIT ${data.limit}
    `) as { otherId: string; messageCount: number; lastActiveAt: string | null }[];

    const out = rows.map((r) => ({
      uniqueId: r.otherId,
      messageCount: r.messageCount ?? 0,
    }));

    if (out.length < data.limit) {
      const have = new Set(out.map((x) => x.uniqueId));
      const more = (await s`
        SELECT following_id AS "otherId"
        FROM follows
        WHERE follower_id = ${me}
        ORDER BY created_at DESC
        LIMIT ${data.limit * 2}
      `) as { otherId: string }[];
      for (const r of more) {
        if (have.has(r.otherId)) continue;
        out.push({ uniqueId: r.otherId, messageCount: 0 });
        have.add(r.otherId);
        if (out.length >= data.limit) break;
      }
    }

    return out;
  });

async function isMutual(a: string, b: string) {
  const s = await db();
  const rows = (await s`
    SELECT follower_id FROM follows
    WHERE (follower_id = ${a} AND following_id = ${b})
       OR (follower_id = ${b} AND following_id = ${a})
  `) as { follower_id: string }[];
  return rows.some((r) => r.follower_id === a) && rows.some((r) => r.follower_id === b);
}

// ---------------- Direct messages (text-only, mutual only) ----------------

function pair(a: string, b: string): [string, string] {
  return a < b ? [a, b] : [b, a];
}

export const openOrCreateThread = createServerFn({ method: "POST" })
  .inputValidator((d: { deviceKey: string; otherId: string; meId?: string }) => {
    requireDeviceKey(d.deviceKey);
    const other = clean(d.otherId);
    if (!other) throw new Error("Invalid users");
    return { deviceKey: d.deviceKey.trim(), otherId: other, meId: d.meId?.trim() };
  })
  .handler(async ({ data }) => {
    const { rateLimit } = await import("./security.server");
    rateLimit(`dm-open:${data.deviceKey}`, 15, 60_000);
    const me = await actorFromDevice(data.deviceKey, data.meId);
    const other = data.otherId;
    if (me === other) throw new Error("Invalid users");
    if (!(await isMutual(me, other)))
      throw new Error("You can only chat with people who follow you back");
    const [ua, ub] = pair(me, other);
    const s = await db();
    const existing = (await s`
      SELECT id FROM dm_threads WHERE user_a = ${ua} AND user_b = ${ub} LIMIT 1
    `) as { id: string }[];
    if (existing[0]) return { threadId: existing[0].id };
    const id = rid("dm");
    await s`INSERT INTO dm_threads (id, user_a, user_b) VALUES (${id}, ${ua}, ${ub})`;
    return { threadId: id };
  });

export const getInboxBadge = createServerFn({ method: "POST" })
  .inputValidator((d: { deviceKey: string; meId?: string }) => {
    requireDeviceKey(d.deviceKey);
    return { deviceKey: d.deviceKey.trim(), meId: d.meId?.trim() };
  })
  .handler(async ({ data }) => {
    const me = await actorFromDevice(data.deviceKey, data.meId, `dm-badge:${data.deviceKey}`);
    const s = await db();
    await ensureDmExtras(s);
    const unreadRows = (await s`
      SELECT COUNT(*)::int AS n
      FROM dm_messages m
      JOIN dm_threads t ON t.id = m.thread_id
      WHERE (t.user_a = ${me} OR t.user_b = ${me})
        AND m.sender_id <> ${me}
        AND m.deleted_at IS NULL
        AND m.created_at > COALESCE(
          CASE WHEN t.user_a = ${me} THEN t.user_a_last_read ELSE t.user_b_last_read END,
          '1970-01-01'::timestamptz
        )
    `) as { n: number }[];
    const reqRows = (await s`
      SELECT COUNT(*)::int AS n FROM follow_requests
      WHERE target_id = ${me} AND status = 'pending'
    `) as { n: number }[];
    const unreadMessages = unreadRows[0]?.n ?? 0;
    const pendingRequests = reqRows[0]?.n ?? 0;

    await s`
      CREATE TABLE IF NOT EXISTS post_reply_reads (
        user_id text NOT NULL,
        post_id text NOT NULL,
        last_read_at timestamptz NOT NULL DEFAULT now(),
        PRIMARY KEY (user_id, post_id)
      )
    `;
    const replyRows = (await s`
      SELECT COUNT(*)::int AS n
      FROM post_comments c
      JOIN questions q ON q.id = c.post_id
      LEFT JOIN post_reply_reads r
        ON r.user_id = ${me} AND r.post_id = c.post_id
      WHERE q.unique_id = ${me}
        AND c.unique_id <> ${me}
        AND COALESCE(c.is_virtual, false) = false
        AND c.created_at > COALESCE(r.last_read_at, now() - interval '7 days')
    `) as { n: number }[];
    const unreadReplies = replyRows[0]?.n ?? 0;

    return {
      unreadMessages,
      pendingRequests,
      unreadReplies,
      total: unreadMessages + pendingRequests + unreadReplies,
    };
  });

export const listThreads = createServerFn({ method: "POST" })
  .inputValidator((d: { deviceKey: string; meId?: string }) => {
    requireDeviceKey(d.deviceKey);
    return { deviceKey: d.deviceKey.trim(), meId: d.meId?.trim() };
  })
  .handler(async ({ data }) => {
    const me = await actorFromDevice(data.deviceKey, data.meId, `dm-threads:${data.deviceKey}`);
    const s = await db();
    await ensureDmExtras(s);
    const rows = (await s`
      SELECT t.id,
             CASE WHEN t.user_a = ${me} THEN t.user_b ELSE t.user_a END AS "otherId",
             t.last_message_at AS "lastMessageAt",
             (SELECT CASE WHEN m.deleted_at IS NOT NULL THEN 'This message was deleted' ELSE m.body END
              FROM dm_messages m WHERE m.thread_id = t.id ORDER BY created_at DESC LIMIT 1) AS preview,
             (
               SELECT COUNT(*)::int FROM dm_messages m
               WHERE m.thread_id = t.id
                 AND m.sender_id <> ${me}
                 AND m.deleted_at IS NULL
                 AND m.created_at > COALESCE(
                   CASE WHEN t.user_a = ${me} THEN t.user_a_last_read ELSE t.user_b_last_read END,
                   '1970-01-01'::timestamptz
                 )
             ) AS "unreadCount"
      FROM dm_threads t
      WHERE t.user_a = ${me} OR t.user_b = ${me}
      ORDER BY t.last_message_at DESC
    `) as {
      id: string;
      otherId: string;
      lastMessageAt: string;
      preview: string | null;
      unreadCount: number;
    }[];
    return rows;
  });

export const markThreadRead = createServerFn({ method: "POST" })
  .inputValidator((d: { deviceKey: string; threadId: string; meId?: string }) => {
    requireDeviceKey(d.deviceKey);
    const threadId = String(d.threadId ?? "").trim().slice(0, 48);
    if (!threadId) throw new Error("Thread required");
    return { deviceKey: d.deviceKey.trim(), threadId, meId: d.meId?.trim() };
  })
  .handler(async ({ data }) => {
    const me = await actorFromDevice(data.deviceKey, data.meId);
    const s = await db();
    await ensureDmExtras(s);
    const t = (await s`
      SELECT user_a, user_b FROM dm_threads WHERE id = ${data.threadId} LIMIT 1
    `) as { user_a: string; user_b: string }[];
    if (!t[0] || (t[0].user_a !== me && t[0].user_b !== me)) throw new Error("Thread not found");
    if (t[0].user_a === me) {
      await s`UPDATE dm_threads SET user_a_last_read = now() WHERE id = ${data.threadId}`;
    } else {
      await s`UPDATE dm_threads SET user_b_last_read = now() WHERE id = ${data.threadId}`;
    }
    return { ok: true };
  });

export const listMessages = createServerFn({ method: "POST" })
  .inputValidator((d: { deviceKey: string; threadId: string; meId?: string }) => {
    requireDeviceKey(d.deviceKey);
    const threadId = String(d.threadId ?? "").trim().slice(0, 48);
    if (!threadId) throw new Error("Thread required");
    return { deviceKey: d.deviceKey.trim(), threadId, meId: d.meId?.trim() };
  })
  .handler(async ({ data }) => {
    // Soft limit — chat polls ~1/sec (do not double-limit via actorFromDevice)
    const { rateLimit } = await import("./security.server");
    rateLimit(`dm-read:${data.deviceKey}`, 180, 60_000);
    const me = await actorFromDevice(data.deviceKey, data.meId);
    if (isDemoThreadId(data.threadId)) {
      throw new Error("Demo chats are disabled. Follow someone back to start a real conversation.");
    }
    const s = await db();
    await ensureDmExtras(s);
    const t = (await s`
      SELECT user_a, user_b, user_a_last_read, user_b_last_read,
             user_a_typing_until, user_b_typing_until
      FROM dm_threads WHERE id = ${data.threadId} LIMIT 1
    `) as {
      user_a: string;
      user_b: string;
      user_a_last_read: string | null;
      user_b_last_read: string | null;
      user_a_typing_until: string | null;
      user_b_typing_until: string | null;
    }[];
    if (!t[0] || (t[0].user_a !== me && t[0].user_b !== me)) {
      throw new Error("Thread not found");
    }
    const row = t[0];
    const other = row.user_a === me ? row.user_b : row.user_a;
    const iAmA = row.user_a === me;
    // Read-only poll — markThreadRead updates last-read separately
    const otherLastRead = iAmA ? row.user_b_last_read : row.user_a_last_read;
    const otherTypingUntil = iAmA ? row.user_b_typing_until : row.user_a_typing_until;
    const otherTyping =
      !!otherTypingUntil && new Date(otherTypingUntil).getTime() > Date.now() - 500;

    const msgs = (await s`
      SELECT m.id,
             m.sender_id AS "senderId",
             m.body,
             m.created_at AS "createdAt",
             m.reply_to_id AS "replyToId",
             m.deleted_at AS "deletedAt",
             r.body AS "replyBody",
             r.sender_id AS "replySenderId",
             r.deleted_at AS "replyDeletedAt"
      FROM dm_messages m
      LEFT JOIN dm_messages r ON r.id = m.reply_to_id
      WHERE m.thread_id = ${data.threadId}
      ORDER BY m.created_at ASC
      LIMIT 500
    `) as {
      id: string;
      senderId: string;
      body: string;
      createdAt: string;
      replyToId: string | null;
      deletedAt: string | null;
      replyBody: string | null;
      replySenderId: string | null;
      replyDeletedAt: string | null;
    }[];

    const otherReadAt = otherLastRead ? new Date(otherLastRead).getTime() : 0;
    const messages = msgs.map((m) => {
      const deleted = !!m.deletedAt;
      const createdMs = new Date(m.createdAt).getTime();
      const mine = m.senderId === me;
      return {
        id: m.id,
        senderId: m.senderId,
        body: deleted ? "" : m.body,
        createdAt: m.createdAt,
        deleted,
        replyToId: m.replyToId,
        replyPreview:
          m.replyToId == null
            ? null
            : {
                senderId: m.replySenderId ?? "",
                body: m.replyDeletedAt ? "This message was deleted" : (m.replyBody ?? ""),
              },
        status: mine
          ? ((otherReadAt >= createdMs ? "read" : "delivered") as "sent" | "delivered" | "read")
          : ("delivered" as const),
      };
    });

    return { otherId: other, otherTyping, messages };
  });

/** Run DM column migrations once per process — never on every poll/send. */
let _dmExtrasReady: Promise<void> | null = null;
async function ensureDmExtras(s: Awaited<ReturnType<typeof db>>) {
  if (_dmExtrasReady) return _dmExtrasReady;
  _dmExtrasReady = (async () => {
    await s`ALTER TABLE dm_threads ADD COLUMN IF NOT EXISTS user_a_last_read timestamptz`;
    await s`ALTER TABLE dm_threads ADD COLUMN IF NOT EXISTS user_b_last_read timestamptz`;
    await s`ALTER TABLE dm_threads ADD COLUMN IF NOT EXISTS user_a_typing_until timestamptz`;
    await s`ALTER TABLE dm_threads ADD COLUMN IF NOT EXISTS user_b_typing_until timestamptz`;
    await s`ALTER TABLE dm_messages ADD COLUMN IF NOT EXISTS reply_to_id text`;
    await s`ALTER TABLE dm_messages ADD COLUMN IF NOT EXISTS deleted_at timestamptz`;
  })().catch((err) => {
    _dmExtrasReady = null;
    throw err;
  });
  return _dmExtrasReady;
}

export const setTyping = createServerFn({ method: "POST" })
  .inputValidator((d: { deviceKey: string; threadId: string; typing: boolean; meId?: string }) => {
    requireDeviceKey(d.deviceKey);
    const threadId = String(d.threadId ?? "").trim().slice(0, 48);
    if (!threadId) throw new Error("Thread required");
    return {
      deviceKey: d.deviceKey.trim(),
      threadId,
      typing: !!d.typing,
      meId: d.meId?.trim(),
    };
  })
  .handler(async ({ data }) => {
    const { rateLimit } = await import("./security.server");
    rateLimit(`dm-typing:${data.deviceKey}`, 60, 60_000);
    const me = await actorFromDevice(data.deviceKey, data.meId);
    const s = await db();
    await ensureDmExtras(s);
    const t = (await s`
      SELECT user_a, user_b FROM dm_threads WHERE id = ${data.threadId} LIMIT 1
    `) as { user_a: string; user_b: string }[];
    if (!t[0] || (t[0].user_a !== me && t[0].user_b !== me)) throw new Error("Thread not found");
    const until = data.typing ? new Date(Date.now() + 3500).toISOString() : null;
    if (t[0].user_a === me) {
      await s`UPDATE dm_threads SET user_a_typing_until = ${until} WHERE id = ${data.threadId}`;
    } else {
      await s`UPDATE dm_threads SET user_b_typing_until = ${until} WHERE id = ${data.threadId}`;
    }
    return { ok: true };
  });

export const deleteMessage = createServerFn({ method: "POST" })
  .inputValidator((d: { deviceKey: string; messageId: string; meId?: string }) => {
    requireDeviceKey(d.deviceKey);
    const messageId = String(d.messageId ?? "").trim().slice(0, 48);
    if (!messageId) throw new Error("Message required");
    return { deviceKey: d.deviceKey.trim(), messageId, meId: d.meId?.trim() };
  })
  .handler(async ({ data }) => {
    const me = await actorFromDevice(data.deviceKey, data.meId, `dm-del:${data.deviceKey}`);
    const s = await db();
    await ensureDmExtras(s);
    const rows = (await s`
      SELECT id, sender_id FROM dm_messages WHERE id = ${data.messageId} LIMIT 1
    `) as { id: string; sender_id: string }[];
    if (!rows[0]) throw new Error("Message not found");
    if (rows[0].sender_id !== me) throw new Error("You can only delete your messages");
    await s`UPDATE dm_messages SET deleted_at = now(), body = '' WHERE id = ${data.messageId}`;
    return { ok: true };
  });

export const sendMessage = createServerFn({ method: "POST" })
  .inputValidator((d: {
    deviceKey: string;
    threadId: string;
    body: string;
    meId?: string;
    replyToId?: string;
  }) => {
    requireDeviceKey(d.deviceKey);
    const body = String(d.body ?? "").trim();
    if (!body) throw new Error("Empty message");
    if (body.length > 2000) throw new Error("Too long");
    const threadId = String(d.threadId ?? "").trim().slice(0, 48);
    if (!threadId) throw new Error("Thread required");
    const replyToId = d.replyToId ? String(d.replyToId).trim().slice(0, 48) : undefined;
    return {
      deviceKey: d.deviceKey.trim(),
      threadId,
      body,
      meId: d.meId?.trim(),
      replyToId,
    };
  })
  .handler(async ({ data }) => {
    const { rateLimit, sanitizeUserText } = await import("./security.server");
    rateLimit(`dm-send:${data.deviceKey}`, 60, 60_000);
    const me = await actorFromDevice(data.deviceKey, data.meId);
    const body = sanitizeUserText(data.body, 2000);
    if (!body) throw new Error("Empty message");
    if (isDemoThreadId(data.threadId)) {
      throw new Error("This is a demo chat. Follow someone back to unlock real messaging.");
    }
    const s = await db();
    await ensureDmExtras(s);
    const t = (await s`
      SELECT user_a, user_b FROM dm_threads WHERE id = ${data.threadId} LIMIT 1
    `) as { user_a: string; user_b: string }[];
    if (!t[0] || (t[0].user_a !== me && t[0].user_b !== me)) throw new Error("Thread not found");
    const other = t[0].user_a === me ? t[0].user_b : t[0].user_a;
    if (!(await isMutual(me, other))) throw new Error("Not mutual followers anymore");
    let replyToId: string | null = data.replyToId ?? null;
    if (replyToId) {
      const ok = (await s`
        SELECT id FROM dm_messages
        WHERE id = ${replyToId} AND thread_id = ${data.threadId} LIMIT 1
      `) as { id: string }[];
      if (!ok[0]) replyToId = null;
    }
    const id = rid("msg");
    const createdAt = new Date().toISOString();
    await s`
      INSERT INTO dm_messages (id, thread_id, sender_id, body, reply_to_id, created_at)
      VALUES (${id}, ${data.threadId}, ${me}, ${body}, ${replyToId}, ${createdAt}::timestamptz)
    `;
    if (t[0].user_a === me) {
      await s`UPDATE dm_threads SET last_message_at = ${createdAt}::timestamptz, user_a_typing_until = null WHERE id = ${data.threadId}`;
    } else {
      await s`UPDATE dm_threads SET last_message_at = ${createdAt}::timestamptz, user_b_typing_until = null WHERE id = ${data.threadId}`;
    }
    // Don't block send on push delivery
    void import("./push.server")
      .then(({ sendPushToUser }) =>
        sendPushToUser(other, {
          title: `New message from ${me}`,
          body: body.slice(0, 120),
          url: "/messages",
          tag: `dm-${data.threadId}`,
        }),
      )
      .catch((err) => {
        console.error("[push] dm notify failed:", err instanceof Error ? err.message : err);
      });
    return { id, createdAt, senderId: me, body, replyToId };
  });

// ---------------- Push subscriptions ----------------

export const getVapidPublicKey = createServerFn({ method: "GET" }).handler(async () => {
  const { getEnv } = await import("./env.server");
  return { publicKey: getEnv("VAPID_PUBLIC_KEY") || process.env.VAPID_PUBLIC_KEY || "" };
});

export const savePushSubscription = createServerFn({ method: "POST" })
  .inputValidator((d: { deviceKey: string; userId?: string; endpoint: string; p256dh: string; auth: string }) => {
    requireDeviceKey(d.deviceKey);
    if (!d.endpoint || !d.p256dh || !d.auth) throw new Error("Invalid subscription");
    return {
      deviceKey: d.deviceKey.trim(),
      userId: d.userId?.trim(),
      endpoint: d.endpoint.slice(0, 512),
      p256dh: d.p256dh.slice(0, 256),
      auth: d.auth.slice(0, 128),
    };
  })
  .handler(async ({ data }) => {
    const uid = await actorFromDevice(data.deviceKey, data.userId);
    const s = await db();
    await s`
      INSERT INTO push_subscriptions (endpoint, user_id, p256dh, auth)
      VALUES (${data.endpoint}, ${uid}, ${data.p256dh}, ${data.auth})
      ON CONFLICT (endpoint) DO UPDATE SET
        user_id = EXCLUDED.user_id,
        p256dh = EXCLUDED.p256dh,
        auth = EXCLUDED.auth
    `;
    return { ok: true };
  });

export const deletePushSubscription = createServerFn({ method: "POST" })
  .inputValidator((d: { endpoint: string }) => d)
  .handler(async ({ data }) => {
    const s = await db();
    await s`DELETE FROM push_subscriptions WHERE endpoint = ${data.endpoint}`;
    return { ok: true };
  });

// ---------------- Quizzes (admin-created) ----------------

export type DbQuiz = {
  id: string;
  community_slug: string | null;
  title: string;
  description: string;
  difficulty?: "easy" | "medium" | "hard";
  questions_count: number;
  bank_size?: number;
  minutes: number;
  coins: number;
  created_at: string;
};

export const listQuizzes = createServerFn({ method: "GET" }).handler(async () => {
  try {
    const s = await db();
    const rows = (await s`
      SELECT id, community_slug, title, description,
             questions_count, minutes, coins, created_at::text AS created_at
      FROM quizzes
      ORDER BY created_at DESC
    `) as DbQuiz[];
    if (rows.length > 0) {
      return rows.map((r) => {
        const bank = quizMetaFromBank(r.id);
        return bank
          ? ({
              ...r,
              difficulty: bank.difficulty,
              questions_count: bank.questions_count,
              bank_size: bank.bank_size,
              minutes: bank.minutes,
              description: r.description || bank.description,
            } as DbQuiz)
          : r;
      });
    }
  } catch {
    /* fall through to static bank */
  }
  return QUIZ_BANK_LIST as DbQuiz[];
});

export const getQuiz = createServerFn({ method: "GET" })
  .inputValidator((d: { id: string }) => {
    if (!d.id?.trim()) throw new Error("id required");
    return { id: d.id.trim().slice(0, 80) };
  })
  .handler(async ({ data }) => {
    try {
      const s = await db();
      const rows = (await s`
        SELECT id, community_slug, title, description,
               questions_count, minutes, coins, created_at::text AS created_at
        FROM quizzes WHERE id = ${data.id} LIMIT 1
      `) as DbQuiz[];
      if (rows[0]) {
        const bank = quizMetaFromBank(data.id);
        return bank
          ? ({
              ...rows[0],
              difficulty: bank.difficulty,
              questions_count: bank.questions_count,
              bank_size: bank.bank_size,
              minutes: bank.minutes,
              description: rows[0].description || bank.description,
            } as DbQuiz)
          : rows[0];
      }
    } catch {
      /* fall through */
    }
    return quizMetaFromBank(data.id) as DbQuiz | null;
  });

export const createQuiz = createServerFn({ method: "POST" })
  .inputValidator((d: {
    title: string;
    communitySlug?: string;
    description?: string;
    questionsCount?: number;
    minutes?: number;
    coins?: number;
  }) => {
    if (!d.title?.trim()) throw new Error("Title required");
    return d;
  })
  .handler(async ({ data }) => {
    const { requireAdmin } = await import("./security.server");
    await requireAdmin();
    const s = await db();
    const id = rid("qz");
    await s`
      INSERT INTO quizzes (id, community_slug, title, description, questions_count, minutes, coins)
      VALUES (${id}, ${data.communitySlug || null}, ${data.title.slice(0, 200)},
        ${(data.description || "").slice(0, 2000)},
        ${Math.max(0, Math.floor(Number(data.questionsCount) || 0))},
        ${Math.max(0, Math.floor(Number(data.minutes) || 0))},
        ${Math.max(0, Math.floor(Number(data.coins) || 0))})
    `;
    try {
      const { sendPushToAll } = await import("./push.server");
      await sendPushToAll({
        title: "New quiz on Syncpedia",
        body: data.title.slice(0, 120),
        url: "/quizzes?tab=quizzes",
        tag: `quiz-${id}`,
      });
    } catch {}
    return { id };
  });

export const deleteQuiz = createServerFn({ method: "POST" })
  .inputValidator((d: { id: string }) => d)
  .handler(async ({ data }) => {
    const { requireAdmin } = await import("./security.server");
    await requireAdmin();
    const s = await db();
    await s`DELETE FROM quizzes WHERE id = ${data.id}`;
    return { ok: true };
  });