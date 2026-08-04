import { createServerFn } from "@tanstack/react-start";

export type PostComment = {
  id: string;
  post_id: string;
  unique_id: string;
  role_label: string;
  mentor: boolean;
  body: string;
  votes: number;
  parent_id: string | null;
  is_virtual: boolean;
  created_at: string;
};

export const listPostComments = createServerFn({ method: "GET" })
  .inputValidator((d: { postId: string }) => {
    const postId = String(d.postId ?? "").trim().slice(0, 80);
    if (!postId) throw new Error("postId required");
    return { postId };
  })
  .handler(async ({ data }) => {
    const { getDb } = await import("./db-access.server");
    const s = await getDb();
    if (!s) return [] as PostComment[];
    const { ensurePostCommentsForId } = await import("./comments.server");
    await ensurePostCommentsForId(s, data.postId);
    const rows = (await s`
      SELECT id, post_id, unique_id, role_label, mentor, body, votes, parent_id, is_virtual, created_at::text AS created_at
      FROM post_comments
      WHERE post_id = ${data.postId}
      ORDER BY created_at ASC
      LIMIT 80
    `) as PostComment[];
    // Never expose personal names in public comment payloads
    return rows.map((r) => ({
      ...r,
      role_label:
        r.mentor || /^mentor$/i.test(r.role_label)
          ? "Mentor"
          : "Student",
    }));
  });

export const createPostComment = createServerFn({ method: "POST" })
  .inputValidator((d: { deviceKey: string; postId: string; body: string }) => {
    const postId = String(d.postId ?? "").trim().slice(0, 80);
    const body = String(d.body ?? "").trim().slice(0, 2000);
    if (!postId) throw new Error("postId required");
    if (!body) throw new Error("Comment required");
    return { deviceKey: String(d.deviceKey ?? "").trim(), postId, body };
  })
  .handler(async ({ data }) => {
    const { isValidDeviceKey, rateLimit } = await import("./security.server");
    if (!isValidDeviceKey(data.deviceKey)) throw new Error("Sign in to comment.");
    rateLimit(`comment:${data.deviceKey}`, 30, 60_000);

    const { tryProfileFromDevice } = await import("./profile-auth.server");
    const profile = await tryProfileFromDevice(data.deviceKey);
    if (!profile) throw new Error("Create your profile first.");

    const { getDb } = await import("./db-access.server");
    const s = await getDb();
    if (!s) throw new Error("Database unavailable");

    const id = `c_${Math.random().toString(36).slice(2, 10)}`;
    // Public UI shows Syncpedia ID only — never store real names as role_label
    const role = "Student";

    await s`
      INSERT INTO post_comments (id, post_id, unique_id, role_label, mentor, body, votes, is_virtual, created_at)
      VALUES (${id}, ${data.postId}, ${profile.unique_id}, ${role}, false, ${data.body}, 0, false, now())
    `;
    await s`
      UPDATE questions SET comments = (
        SELECT COUNT(*)::int FROM post_comments WHERE post_id = ${data.postId}
      )
      WHERE id = ${data.postId}
    `;

    // Notify post author (bell + optional push) — never notify yourself
    try {
      const owners = (await s`
        SELECT unique_id, title FROM questions WHERE id = ${data.postId} LIMIT 1
      `) as { unique_id: string; title: string }[];
      const owner = owners[0]?.unique_id?.trim();
      if (owner && owner !== profile.unique_id) {
        void import("./push.server")
          .then(({ sendPushToUser }) =>
            sendPushToUser(owner, {
              title: "New reply on your post",
              body: `${profile.unique_id}: ${data.body.slice(0, 100)}`,
              url: `/p/${encodeURIComponent(data.postId)}`,
              tag: `reply-${data.postId}`,
            }),
          )
          .catch(() => {});
      }
    } catch {
      /* optional */
    }

    return { id };
  });

export const listUnreadPostReplies = createServerFn({ method: "POST" })
  .inputValidator((d: { deviceKey: string; meId?: string }) => {
    const deviceKey = String(d.deviceKey ?? "").trim();
    if (!deviceKey) throw new Error("Sign in to continue.");
    return { deviceKey, meId: d.meId?.trim() };
  })
  .handler(async ({ data }) => {
    const { tryProfileFromDevice } = await import("./profile-auth.server");
    const profile = await tryProfileFromDevice(data.deviceKey);
    const me = (data.meId || profile?.unique_id || "").trim();
    if (!me) return [] as {
      postId: string;
      title: string;
      preview: string;
      fromId: string;
      createdAt: string;
      unreadCount: number;
    }[];

    const { getDb } = await import("./db-access.server");
    const s = await getDb();
    if (!s) return [];
    await s`
      CREATE TABLE IF NOT EXISTS post_reply_reads (
        user_id text NOT NULL,
        post_id text NOT NULL,
        last_read_at timestamptz NOT NULL DEFAULT now(),
        PRIMARY KEY (user_id, post_id)
      )
    `;

    const rows = (await s`
      SELECT q.id AS "postId",
             q.title AS title,
             COUNT(*)::int AS "unreadCount",
             MAX(c.created_at)::text AS "createdAt",
             (
               SELECT c2.unique_id FROM post_comments c2
               WHERE c2.post_id = q.id AND c2.unique_id <> ${me}
                 AND COALESCE(c2.is_virtual, false) = false
               ORDER BY c2.created_at DESC LIMIT 1
             ) AS "fromId",
             (
               SELECT c2.body FROM post_comments c2
               WHERE c2.post_id = q.id AND c2.unique_id <> ${me}
                 AND COALESCE(c2.is_virtual, false) = false
               ORDER BY c2.created_at DESC LIMIT 1
             ) AS preview
      FROM questions q
      JOIN post_comments c ON c.post_id = q.id
      LEFT JOIN post_reply_reads r
        ON r.user_id = ${me} AND r.post_id = q.id
      WHERE q.unique_id = ${me}
        AND c.unique_id <> ${me}
        AND COALESCE(c.is_virtual, false) = false
        AND c.created_at > COALESCE(r.last_read_at, now() - interval '7 days')
      GROUP BY q.id, q.title
      ORDER BY MAX(c.created_at) DESC
      LIMIT 20
    `) as {
      postId: string;
      title: string;
      preview: string;
      fromId: string;
      createdAt: string;
      unreadCount: number;
    }[];
    return rows;
  });

export const markPostRepliesRead = createServerFn({ method: "POST" })
  .inputValidator((d: { deviceKey: string; postId: string; meId?: string }) => {
    const deviceKey = String(d.deviceKey ?? "").trim();
    const postId = String(d.postId ?? "").trim().slice(0, 80);
    if (!deviceKey) throw new Error("Sign in to continue.");
    if (!postId) throw new Error("postId required");
    return { deviceKey, postId, meId: d.meId?.trim() };
  })
  .handler(async ({ data }) => {
    const { tryProfileFromDevice } = await import("./profile-auth.server");
    const profile = await tryProfileFromDevice(data.deviceKey);
    const me = (data.meId || profile?.unique_id || "").trim();
    if (!me) return { ok: false };

    const { getDb } = await import("./db-access.server");
    const s = await getDb();
    if (!s) return { ok: false };
    await s`
      CREATE TABLE IF NOT EXISTS post_reply_reads (
        user_id text NOT NULL,
        post_id text NOT NULL,
        last_read_at timestamptz NOT NULL DEFAULT now(),
        PRIMARY KEY (user_id, post_id)
      )
    `;
    await s`
      INSERT INTO post_reply_reads (user_id, post_id, last_read_at)
      VALUES (${me}, ${data.postId}, now())
      ON CONFLICT (user_id, post_id) DO UPDATE SET last_read_at = now()
    `;
    return { ok: true };
  });

export const deletePostComment = createServerFn({ method: "POST" })
  .inputValidator((d: { deviceKey: string; commentId: string }) => {
    const commentId = String(d.commentId ?? "").trim().slice(0, 80);
    if (!commentId) throw new Error("Comment required");
    return { deviceKey: String(d.deviceKey ?? "").trim(), commentId };
  })
  .handler(async ({ data }) => {
    const { isValidDeviceKey, rateLimit } = await import("./security.server");
    if (!isValidDeviceKey(data.deviceKey)) throw new Error("Sign in to delete.");
    rateLimit(`comment-del:${data.deviceKey}`, 30, 60_000);

    const { tryProfileFromDevice } = await import("./profile-auth.server");
    const profile = await tryProfileFromDevice(data.deviceKey);
    if (!profile) throw new Error("Sign in to delete.");

    const { getDb } = await import("./db-access.server");
    const s = await getDb();
    if (!s) throw new Error("Database unavailable");

    const rows = (await s`
      SELECT id, post_id, unique_id, is_virtual
      FROM post_comments WHERE id = ${data.commentId} LIMIT 1
    `) as { id: string; post_id: string; unique_id: string; is_virtual: boolean }[];
    const row = rows[0];
    if (!row) throw new Error("Comment not found");
    if (row.is_virtual) throw new Error("This reply can’t be deleted");
    if (row.unique_id !== profile.unique_id) {
      throw new Error("You can only delete your own comments");
    }

    await s`DELETE FROM post_comments WHERE id = ${data.commentId}`;
    await s`
      UPDATE questions SET comments = (
        SELECT COUNT(*)::int FROM post_comments WHERE post_id = ${row.post_id}
      )
      WHERE id = ${row.post_id}
    `;

    return { ok: true, postId: row.post_id };
  });
