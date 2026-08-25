import { createServerFn } from "@tanstack/react-start";
import { isValidDeviceKey } from "./security.server";

const SLUG_RE = /^[a-z0-9-]{2,48}$/;

type Sql = ReturnType<typeof import("./db.server").sql>;

export async function ensureCommunityMembershipsSchema(s: Sql) {
  await s`
    CREATE TABLE IF NOT EXISTS community_memberships (
      user_unique_id text NOT NULL,
      community_slug text NOT NULL,
      created_at timestamptz DEFAULT now(),
      PRIMARY KEY (user_unique_id, community_slug)
    )
  `;
  await s`CREATE INDEX IF NOT EXISTS community_memberships_user_idx ON community_memberships (user_unique_id)`;
}

function normSlug(raw: string): string | null {
  const slug = String(raw || "").trim().toLowerCase();
  if (!SLUG_RE.test(slug)) return null;
  return slug;
}

async function uidForDevice(s: Sql, deviceKey: string): Promise<string | null> {
  const { tryProfileFromDevice } = await import("./profile-auth.server");
  const profile = await tryProfileFromDevice(deviceKey);
  const uid = String(profile?.unique_id || "").trim().toUpperCase();
  return uid || null;
}

export type MembershipList = { slugs: string[]; linked: boolean };

async function listForUid(s: Sql, uid: string): Promise<string[]> {
  const rows = (await s`
    SELECT community_slug FROM community_memberships
    WHERE user_unique_id = ${uid}
    ORDER BY created_at DESC
  `) as { community_slug: string }[];
  return rows.map((r) => r.community_slug);
}

export const listMyJoinedCommunities = createServerFn({ method: "POST" })
  .inputValidator((d: { deviceKey: string }) => {
    if (!isValidDeviceKey(d.deviceKey)) throw new Error("Sign in to load communities.");
    return { deviceKey: d.deviceKey };
  })
  .handler(async ({ data }) => {
    const { getDb } = await import("./db-access.server");
    const s = await getDb();
    if (!s) return { slugs: [] as string[], linked: false };
    await ensureCommunityMembershipsSchema(s);
    const uid = await uidForDevice(s, data.deviceKey);
    if (!uid) return { slugs: [] as string[], linked: false };
    return { slugs: await listForUid(s, uid), linked: true };
  });

export const importLocalCommunityJoins = createServerFn({ method: "POST" })
  .inputValidator((d: { deviceKey: string; slugs: string[] }) => {
    if (!isValidDeviceKey(d.deviceKey)) throw new Error("Sign in required.");
    const slugs = (Array.isArray(d.slugs) ? d.slugs : [])
      .map((x) => normSlug(String(x)))
      .filter((x): x is string => !!x)
      .slice(0, 80);
    return { deviceKey: d.deviceKey, slugs };
  })
  .handler(async ({ data }) => {
    const { getDb } = await import("./db-access.server");
    const s = await getDb();
    if (!s) return { slugs: [] as string[], linked: false };
    await ensureCommunityMembershipsSchema(s);
    const uid = await uidForDevice(s, data.deviceKey);
    if (!uid) return { slugs: [] as string[], linked: false };
    for (const slug of data.slugs) {
      await s`
        INSERT INTO community_memberships (user_unique_id, community_slug)
        VALUES (${uid}, ${slug})
        ON CONFLICT (user_unique_id, community_slug) DO NOTHING
      `;
    }
    return { slugs: await listForUid(s, uid), linked: true };
  });

export const setCommunityJoined = createServerFn({ method: "POST" })
  .inputValidator((d: { deviceKey: string; slug: string; joined: boolean }) => {
    if (!isValidDeviceKey(d.deviceKey)) throw new Error("Sign in to join communities.");
    const slug = normSlug(d.slug);
    if (!slug) throw new Error("Invalid community.");
    return { deviceKey: d.deviceKey, slug, joined: !!d.joined };
  })
  .handler(async ({ data }) => {
    const { getDb } = await import("./db-access.server");
    const s = await getDb();
    if (!s) throw new Error("Database unavailable — try again shortly.");
    await ensureCommunityMembershipsSchema(s);
    const uid = await uidForDevice(s, data.deviceKey);
    if (!uid) throw new Error("Sign in to join communities.");
    if (data.joined) {
      await s`
        INSERT INTO community_memberships (user_unique_id, community_slug)
        VALUES (${uid}, ${data.slug})
        ON CONFLICT (user_unique_id, community_slug) DO NOTHING
      `;
    } else {
      await s`
        DELETE FROM community_memberships
        WHERE user_unique_id = ${uid} AND community_slug = ${data.slug}
      `;
    }
    const slugs = await listForUid(s, uid);
    return { joined: slugs.includes(data.slug), slugs };
  });
