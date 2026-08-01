import { promises as fs } from "node:fs";
import path from "node:path";
import type { DailyHotPost } from "./hot-news";

function cachePath() {
  // Prefer shared volume on VPS when set; else project public data.
  const override = process.env.SYNCPEDIA_HOT_DAILY_PATH;
  if (override) return override;
  return path.join(process.cwd(), "public", "data", "hot-daily.json");
}

export async function readHotDailyCache(): Promise<DailyHotPost[]> {
  try {
    const raw = await fs.readFile(cachePath(), "utf8");
    const parsed = JSON.parse(raw) as { items?: DailyHotPost[]; updatedAt?: string };
    const items = Array.isArray(parsed.items) ? parsed.items : Array.isArray(parsed) ? (parsed as DailyHotPost[]) : [];
    // Treat cache older than 36h as stale so we fall back to live API.
    if (parsed.updatedAt) {
      const age = Date.now() - new Date(parsed.updatedAt).getTime();
      if (age > 36 * 3600 * 1000) return [];
    }
    return items.filter((p) => p && p.slug && p.title);
  } catch {
    return [];
  }
}

export async function writeHotDailyCache(items: DailyHotPost[]): Promise<string> {
  const file = cachePath();
  await fs.mkdir(path.dirname(file), { recursive: true });
  const payload = {
    updatedAt: new Date().toISOString(),
    count: items.length,
    items,
  };
  await fs.writeFile(file, JSON.stringify(payload, null, 2) + "\n", "utf8");
  return file;
}
