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
    const reel = {
      id: newId(),
      name: clean(data.name, 80),
      handle: clean(data.handle || "@syncpedia.technologies", 80),
      url: clean(data.url, 300),
      thumbnail: clean(data.thumbnail, 300),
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
    const reel = await updateReel(reelId, data);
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
