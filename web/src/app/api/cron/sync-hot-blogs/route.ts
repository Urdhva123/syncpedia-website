import { NextResponse } from "next/server";
import { fetchHotFromApp, hotItemToDailyPost } from "@/lib/hot-news";
import { writeHotDailyCache } from "@/lib/hot-daily-cache";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Daily SEO sync: pull ~10 imaged Hot stories from the student app and cache them
 * for the blogs middle section + /blogs/trending/[slug] pages.
 *
 * Secure with CRON_SECRET (Authorization: Bearer … or ?secret=).
 */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const secret = process.env.CRON_SECRET || process.env.SYNC_CRON_SECRET || "";
  const auth = request.headers.get("authorization") || "";
  const token = auth.replace(/^Bearer\s+/i, "").trim() || url.searchParams.get("secret") || "";
  if (secret && token !== secret) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  const limitRaw = Number(url.searchParams.get("limit") || "10");
  const limit = Math.min(20, Math.max(5, Number.isFinite(limitRaw) ? limitRaw : 10));

  try {
    const items = await fetchHotFromApp(limit, { bust: true });
    if (!items.length) {
      return NextResponse.json({ ok: false, error: "No hot items returned", count: 0 }, { status: 502 });
    }
    const posts = items.map((item, i) => hotItemToDailyPost(item, i));
    const file = await writeHotDailyCache(posts);
    return NextResponse.json({
      ok: true,
      count: posts.length,
      file,
      slugs: posts.map((p) => p.slug),
      updatedAt: new Date().toISOString(),
    });
  } catch (e) {
    console.error("[Syncpedia] sync-hot-blogs", e);
    return NextResponse.json({ ok: false, error: "Sync failed" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  return GET(request);
}
