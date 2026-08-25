import { Router } from "express";
import { requireAdmin } from "../middleware/auth.js";
import { clean } from "../utils/clean.js";
import { CustomerSafeError } from "../utils/customer-safe-error.js";
import { cacheDel, cacheGetOrSet } from "../cache/cache.js";
import { keys, reelCacheKeys } from "../cache/keys.js";
import {
  createReel,
  deleteReel,
  listReels,
  newId,
  updateReel,
} from "../repositories/prisma-store.js";
import { fetchInstagramThumbnail, canonicalizeInstagramUrl, igReelCode, localReelThumbExists } from "../services/instagram.service.js";

function withPublicPath(thumb: string): string {
  const t = String(thumb || "").trim();
  if (!t) return "";
  if (t.startsWith("http") || t.startsWith("/")) return t;
  return `/${t}`;
}

function givenThumbIsUsable(thumb: string): boolean {
  const t = withPublicPath(thumb);
  if (!t) return false;
  if (/syncpedia-logo|syncpedia-brand-logo/i.test(t)) return false;
  const m = t.match(/\/assets\/reels\/([A-Za-z0-9_-]+)\.jpe?g$/i);
  if (m) return localReelThumbExists(m[1]);
  return true;
}

async function resolveReelThumbnail(input: {
  thumbnail?: string;
  url?: string;
  excludeId?: string;
}): Promise<string> {
  const url = canonicalizeInstagramUrl(clean(input.url, 500));
  const given = withPublicPath(clean(input.thumbnail, 500));
  if (givenThumbIsUsable(given)) return given;

  if (url) {
    try {
      const ig = await fetchInstagramThumbnail(url);
      const fromIg = withPublicPath(ig.thumbnail);
      if (fromIg && givenThumbIsUsable(fromIg)) return fromIg;
      if (fromIg.startsWith("http")) return fromIg;
    } catch {
      const code = igReelCode(url);
      if (code && localReelThumbExists(code)) return `/assets/reels/${code}.jpg`;
    }
  }

  const all = await listReels(true);
  const latest = all
    .filter((r) => r.id !== input.excludeId && givenThumbIsUsable(String(r.thumbnail || "")))
    .sort((a, b) => String(b.updatedAt || "").localeCompare(String(a.updatedAt || "")));
  return withPublicPath(String(latest[0]?.thumbnail || "/assets/syncpedia-brand-logo.png"));
}

export const reelsRoutes = Router();

reelsRoutes.get("/reels", async (_req, res, next) => {
  try {
    const reels = await cacheGetOrSet(keys.reelsPublic(), () => listReels(false));
    res.json({ ok: true, reels });
  } catch (err) {
    next(err);
  }
});

reelsRoutes.get("/admin/reels", requireAdmin, async (_req, res, next) => {
  try {
    const reels = await cacheGetOrSet(keys.reelsAdmin(), () => listReels(true));
    res.json({ ok: true, reels });
  } catch (err) {
    next(err);
  }
});

reelsRoutes.post("/admin/reels", requireAdmin, async (req, res, next) => {
  try {
    const data = req.body || {};
    const url = canonicalizeInstagramUrl(clean(data.url, 500));
    if (!data.allowDuplicate && url) {
      const key = igReelCode(url) || url.toLowerCase();
      const existing = (await listReels(true)).find((r) => {
        const other = igReelCode(r.url || "") || String(r.url || "").trim().toLowerCase();
        return Boolean(other && other === key);
      });
      if (existing) {
        res.status(409).json({ ok: false, error: "duplicate", reel: existing });
        return;
      }
    }
    const thumbnail = await resolveReelThumbnail({ thumbnail: data.thumbnail, url });
    const reel = {
      id: newId(),
      name: clean(data.name, 80),
      handle: clean(data.handle || "@syncpedia.technologies", 80),
      url,
      thumbnail,
      active: data.active !== false,
      updatedAt: new Date().toISOString(),
    };
    if (!reel.name) throw new CustomerSafeError("name required", 400);
    const created = await createReel(reel);
    await cacheDel(...reelCacheKeys);
    res.status(201).json({ ok: true, reel: created });
  } catch (err) {
    next(err);
  }
});

reelsRoutes.put("/admin/reels/:id", requireAdmin, async (req, res, next) => {
  try {
    const reelId = String(req.params.id);
    const data = req.body || {};
    const name = clean(data.name, 80);
    if (!name) throw new CustomerSafeError("Please enter a reel name.", 400);
    const url = canonicalizeInstagramUrl(clean(data.url, 500));
    const thumbnail = await resolveReelThumbnail({
      thumbnail: data.thumbnail,
      url,
      excludeId: reelId,
    });
    const reel = await updateReel(reelId, {
      name,
      handle: clean(data.handle || "@syncpedia.technologies", 80),
      url,
      thumbnail,
    });
    if (!reel) throw new CustomerSafeError("Not found", 404);
    await cacheDel(...reelCacheKeys);
    res.json({ ok: true, reel });
  } catch (err) {
    next(err);
  }
});

reelsRoutes.delete("/admin/reels/:id", requireAdmin, async (req, res, next) => {
  try {
    await deleteReel(String(req.params.id));
    await cacheDel(...reelCacheKeys);
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});
