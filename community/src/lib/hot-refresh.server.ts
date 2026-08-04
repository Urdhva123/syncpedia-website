import { sql } from "./db.server";
import { normalizeHotTitle, normalizeHotUrl } from "./hot-dedupe";
import { HOT_BUCKETS, HOT_QUERIES, isStudentHotWorthy } from "./hot-topics";
import { ensureHttpsUrlOrNull } from "./url";

type GdeltArticle = {
  url: string;
  title: string;
  seendate: string;
  socialimage: string;
  domain: string;
  sourcecountry: string;
  language: string;
};

// Keep this list short — GDELT allows ~1 request / 5s; long parallel/serial bursts empty the cache.
const QUERIES = HOT_QUERIES;

function parseSeenDate(s: string): Date {
  // Format: YYYYMMDDTHHMMSSZ
  if (!s || s.length < 15) return new Date();
  const iso = `${s.slice(0,4)}-${s.slice(4,6)}-${s.slice(6,8)}T${s.slice(9,11)}:${s.slice(11,13)}:${s.slice(13,15)}Z`;
  const d = new Date(iso);
  return isNaN(d.getTime()) ? new Date() : d;
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** GDELT allows ~1 request / 5s; parallel fan-out returns 429 and empties the Hot tab. */
async function fetchQuery(q: string, max = 25): Promise<GdeltArticle[]> {
  const url = `https://api.gdeltproject.org/api/v2/doc/doc?query=${encodeURIComponent(q)}&mode=ArtList&format=json&maxrecords=${max}&sort=DateDesc`;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch(url, { headers: { "User-Agent": "syncpedia/1.0" } });
      if (res.status === 429) {
        await sleep(5500 * (attempt + 1));
        continue;
      }
      if (!res.ok) return [];
      const json = (await res.json()) as { articles?: GdeltArticle[] };
      return (json.articles ?? []).filter(
        (a) => a.title && a.url && isStudentHotWorthy(a.title, a.language),
      );
    } catch {
      await sleep(2000);
    }
  }
  return [];
}

export async function refreshHotCache(): Promise<{ inserted: number; total: number }> {
  const all: { a: GdeltArticle; category: string }[] = [];
  for (let i = 0; i < QUERIES.length; i++) {
    const { q, category } = QUERIES[i]!;
    if (i > 0) await sleep(5500);
    const arts = await fetchQuery(q, 75);
    for (const a of arts) all.push({ a, category });
  }
  // Dedupe by normalized title (syndicated copies) and URL; prefer entries with images.
  const map = new Map<string, { a: GdeltArticle; category: string }>();
  for (const item of all) {
    const titleKey = normalizeHotTitle(item.a.title);
    const key = titleKey.length >= 18 ? `t:${titleKey}` : `u:${normalizeHotUrl(item.a.url)}`;
    const ex = map.get(key);
    if (!ex || (!ex.a.socialimage && item.a.socialimage)) map.set(key, item);
  }
  // Image-first; only a small tail without thumbnails.
  const withImg = [...map.values()].filter((x) => x.a.socialimage);
  const withoutImg = [...map.values()].filter((x) => !x.a.socialimage);
  const items = [...withImg, ...withoutImg.slice(0, Math.max(8, Math.floor(withImg.length * 0.08)))].slice(0, 400);

  let inserted = 0;
  for (const { a, category } of items) {
    const publishedAt = parseSeenDate(a.seendate).toISOString();
    const canonicalUrl = normalizeHotUrl(a.url);
    const imageUrl = ensureHttpsUrlOrNull(a.socialimage || null);
    const r = await sql()`
      INSERT INTO hot_cache (url, title, image_url, source, source_country, category, published_at, fetched_at)
      VALUES (${canonicalUrl}, ${a.title.trim()}, ${imageUrl}, ${a.domain || null}, ${a.sourcecountry || null}, ${category}, ${publishedAt}, now())
      ON CONFLICT (url) DO UPDATE SET
        title = EXCLUDED.title,
        image_url = COALESCE(EXCLUDED.image_url, hot_cache.image_url),
        source = COALESCE(EXCLUDED.source, hot_cache.source),
        source_country = COALESCE(EXCLUDED.source_country, hot_cache.source_country),
        category = EXCLUDED.category,
        published_at = EXCLUDED.published_at,
        fetched_at = now()
      RETURNING (xmax = 0) AS is_insert
    `;
    if ((r as { is_insert: boolean }[])[0]?.is_insert) inserted++;
  }
  // Drop stale + off-topic legacy categories (memes / generic education dumps).
  await sql()`DELETE FROM hot_cache WHERE published_at < now() - interval '21 days'`;
  await sql()`DELETE FROM hot_cache WHERE NOT (lower(coalesce(category, '')) = ANY(${[...HOT_BUCKETS]}))`;
  await pruneDuplicateHotTitles();
  const [{ c }] = (await sql()`SELECT count(*)::int AS c FROM hot_cache`) as { c: number }[];
  return { inserted, total: c };
}

/** Delete older rows when multiple URLs share the same normalized headline. */
async function pruneDuplicateHotTitles() {
  const rows = (await sql()`
    SELECT id::text AS id, title, image_url, published_at
    FROM hot_cache
    ORDER BY published_at DESC
    LIMIT 2000
  `) as { id: string; title: string; image_url: string | null; published_at: string }[];

  const keep = new Set<string>();
  const drop: string[] = [];

  for (const row of rows) {
    const key = normalizeHotTitle(row.title);
    if (key.length < 18) continue;
    if (keep.has(key)) {
      drop.push(row.id);
      continue;
    }
    keep.add(key);
  }

  if (drop.length) {
    await sql()`DELETE FROM hot_cache WHERE id = ANY(${drop})`;
  }
}

export async function refreshIfStale(maxAgeHours = 6): Promise<boolean> {
  const rows = (await sql()`SELECT max(fetched_at) AS last FROM hot_cache`) as { last: string | null }[];
  const last = rows[0]?.last ? new Date(rows[0].last).getTime() : 0;
  const ageMs = Date.now() - last;
  if (last === 0 || ageMs > maxAgeHours * 3600 * 1000) {
    await refreshHotCache();
    return true;
  }
  return false;
}