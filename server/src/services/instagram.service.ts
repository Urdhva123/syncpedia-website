import fs from "node:fs";
import path from "node:path";
import { getEnv } from "../config/env.js";
import { CustomerSafeError } from "../utils/customer-safe-error.js";

export async function fetchInstagramThumbnail(igUrl: string) {
  if (!/^https?:\/\/(www\.)?instagram\.com\/(reel|p|tv)\//i.test(igUrl)) {
    throw new CustomerSafeError("Valid Instagram reel/post URL required", 400);
  }
  const codeMatch = igUrl.match(/instagram\.com\/(?:reel|p|tv)\/([A-Za-z0-9_-]+)/i);
  const code = codeMatch ? codeMatch[1] : "";
  const cacheDir = path.join(getEnv().ROOT, "assets", "reels");
  fs.mkdirSync(cacheDir, { recursive: true });
  const cacheFile = path.join(cacheDir, `${code}.jpg`);
  if (code && fs.existsSync(cacheFile)) {
    return { ok: true as const, thumbnail: `assets/reels/${code}.jpg`, cached: true };
  }

  try {
    const oembed = `https://www.instagram.com/api/v1/oembed/?url=${encodeURIComponent(igUrl)}&omitscript=true`;
    const igRes = await fetch(oembed, {
      headers: { "User-Agent": "Mozilla/5.0 (compatible; SyncpediaBot/1.0)" },
    });
    if (!igRes.ok) {
      throw new CustomerSafeError("Instagram oEmbed unavailable. Add thumbnail manually.", 502);
    }
    const igData = (await igRes.json()) as any;
    const thumb = igData.thumbnail_url as string | undefined;
    if (!thumb) throw new CustomerSafeError("No thumbnail in oEmbed response", 404);

    if (code) {
      try {
        const imgRes = await fetch(thumb);
        if (imgRes.ok) {
          const buf = Buffer.from(await imgRes.arrayBuffer());
          fs.writeFileSync(cacheFile, buf);
          return { ok: true as const, thumbnail: `assets/reels/${code}.jpg`, cached: true };
        }
      } catch {
        /* fall through to remote URL */
      }
    }
    return { ok: true as const, thumbnail: thumb, cached: false };
  } catch (err) {
    if (err instanceof CustomerSafeError) throw err;
    throw new CustomerSafeError("Could not fetch Instagram thumbnail", 502);
  }
}
