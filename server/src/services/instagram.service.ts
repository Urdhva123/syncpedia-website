import fs from "node:fs";
import path from "node:path";
import { getEnv } from "../config/env.js";
import { CustomerSafeError } from "../utils/customer-safe-error.js";

export function igReelCode(url: string): string {
  const m = String(url || "").match(/instagram\.com\/(?:share\/)?(?:reel|reels|p|tv)\/([A-Za-z0-9_-]+)/i);
  return m ? m[1] : "";
}

/** Strip share-query junk to a stable reel URL. */
export function canonicalizeInstagramUrl(url: string): string {
  const code = igReelCode(url);
  if (code) return `https://www.instagram.com/reel/${code}/`;
  return String(url || "").trim().split("#")[0].split("?")[0];
}

function reelCacheDirs(): string[] {
  const root = getEnv().ROOT;
  return [
    path.join(root, "web/public/assets/reels"),
    path.join(root, "web/.next/standalone/public/assets/reels"),
    path.join(root, "assets/reels"),
  ];
}

export function localReelThumbExists(code: string): boolean {
  if (!code) return false;
  return reelCacheDirs().some((dir) => fs.existsSync(path.join(dir, `${code}.jpg`)));
}

function writeLocalThumb(code: string, buf: Buffer): string {
  for (const dir of reelCacheDirs()) {
    try {
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(path.join(dir, `${code}.jpg`), buf);
    } catch {
      /* best-effort on each deploy path */
    }
  }
  return `/assets/reels/${code}.jpg`;
}

async function downloadImage(src: string): Promise<Buffer | null> {
  try {
    const res = await fetch(src, {
      redirect: "follow",
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
        Accept: "image/avif,image/webp,image/apng,image/*,*/*;q=0.8",
      },
    });
    if (!res.ok) return null;
    const type = String(res.headers.get("content-type") || "");
    if (type && !type.includes("image") && !type.includes("octet-stream")) return null;
    return Buffer.from(await res.arrayBuffer());
  } catch {
    return null;
  }
}

export async function fetchInstagramThumbnail(igUrl: string) {
  const canonical = canonicalizeInstagramUrl(igUrl);
  if (!/^https?:\/\/(www\.)?instagram\.com\/(reel|reels|p|tv)\//i.test(canonical)) {
    throw new CustomerSafeError("Valid Instagram reel/post URL required", 400);
  }
  const code = igReelCode(canonical);
  if (code && localReelThumbExists(code)) {
    return { ok: true as const, thumbnail: `/assets/reels/${code}.jpg`, cached: true };
  }

  const oembed = `https://www.instagram.com/api/v1/oembed/?url=${encodeURIComponent(canonical)}&omitscript=true`;
  try {
    const igRes = await fetch(oembed, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
        Accept: "application/json",
      },
    });
    if (igRes.ok) {
      const igData = (await igRes.json()) as { thumbnail_url?: string };
      const thumb = igData.thumbnail_url;
      if (thumb) {
        if (code) {
          const buf = await downloadImage(thumb);
          if (buf && buf.length > 800) {
            return { ok: true as const, thumbnail: writeLocalThumb(code, buf), cached: true };
          }
        }
        return { ok: true as const, thumbnail: thumb, cached: false };
      }
    }
  } catch {
    /* try media fallback */
  }

  if (code) {
    const pages = [
      `https://www.instagram.com/reel/${code}/embed/`,
      `https://www.instagram.com/p/${code}/embed/`,
      canonical,
    ];
    for (const page of pages) {
      try {
        const res = await fetch(page, {
          redirect: "follow",
          headers: {
            "User-Agent":
              "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
            Accept: "text/html,application/xhtml+xml",
          },
        });
        if (!res.ok) continue;
        const html = await res.text();
        const og =
          html.match(/property=["']og:image["'][^>]*content=["']([^"']+)/i)?.[1] ||
          html.match(/content=["']([^"']+)["'][^>]*property=["']og:image["']/i)?.[1];
        if (!og) continue;
        const buf = await downloadImage(og);
        if (buf && buf.length > 800) {
          return { ok: true as const, thumbnail: writeLocalThumb(code, buf), cached: true };
        }
        return { ok: true as const, thumbnail: og, cached: false };
      } catch {
        /* next page */
      }
    }
  }

  throw new CustomerSafeError("Instagram oEmbed unavailable. Add thumbnail manually.", 502);
}
