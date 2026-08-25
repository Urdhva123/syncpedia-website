import { Router, type Request } from "express";
import { timingSafeEqual } from "node:crypto";
import { requireAdmin } from "../middleware/auth.js";
import { clean } from "../utils/clean.js";
import { CustomerSafeError } from "../utils/customer-safe-error.js";
import { cacheDel, cacheGetOrSet } from "../cache/cache.js";
import { gigCacheKeys, keys } from "../cache/keys.js";
import { getEnv } from "../config/env.js";
import {
  createGig,
  deleteGig,
  getGigById,
  listGigs,
  newId,
  updateGig,
} from "../repositories/prisma-store.js";

export const gigsRoutes = Router();

function headerVal(req: Request, name: string): string {
  const raw = req.headers[name];
  if (Array.isArray(raw)) return String(raw[0] || "");
  return String(raw || "");
}

function gigsKeyOk(req: Request): boolean {
  const expected = getEnv().GIGS_PUBLIC_API_KEY.trim();
  if (!expected) return true;
  const provided = String(
    headerVal(req, "x-api-key") ||
      headerVal(req, "authorization").replace(/^Bearer\s+/i, "") ||
      req.query.key ||
      "",
  ).trim();
  if (!provided || provided.length !== expected.length) return false;
  try {
    return timingSafeEqual(Buffer.from(provided), Buffer.from(expected));
  } catch {
    return false;
  }
}

gigsRoutes.get("/gigs", async (req, res, next) => {
  try {
    if (!gigsKeyOk(req)) throw new CustomerSafeError("Invalid gigs API key", 401);
    const gigs = await cacheGetOrSet(keys.gigsPublic(), () => listGigs(false));
    res.json({ ok: true, gigs });
  } catch (err) {
    next(err);
  }
});

gigsRoutes.get("/gigs/:id", async (req, res, next) => {
  try {
    if (!gigsKeyOk(req)) throw new CustomerSafeError("Invalid gigs API key", 401);
    const gig = await getGigById(decodeURIComponent(String(req.params.id)));
    if (!gig || gig.active === false) throw new CustomerSafeError("Not found", 404);
    res.json({ ok: true, gig });
  } catch (err) {
    next(err);
  }
});

gigsRoutes.get("/admin/gigs", requireAdmin, async (_req, res, next) => {
  try {
    const gigs = await cacheGetOrSet(keys.gigsAdmin(), () => listGigs(true));
    res.json({ ok: true, gigs });
  } catch (err) {
    next(err);
  }
});

gigsRoutes.post("/admin/gigs", requireAdmin, async (req, res, next) => {
  try {
    const data = req.body || {};
    const gig = {
      id: clean(data.id || `gig-${newId()}`, 80),
      title: clean(data.title, 200),
      poster: clean(data.poster, 120),
      description: clean(data.description, 2000),
      imageUrl: clean(data.imageUrl || data.image_url, 800),
      location: clean(data.location, 120),
      duration: clean(data.duration, 80),
      communitySlug: clean(data.communitySlug || data.community_slug, 80),
      pay: Math.max(0, Math.floor(Number(data.pay) || 0)),
      coins: Math.max(0, Math.floor(Number(data.coins) || 0)),
      active: data.active !== false,
    };
    if (!gig.title) throw new CustomerSafeError("title required", 400);
    const created = await createGig(gig);
    await cacheDel(...gigCacheKeys);
    res.status(201).json({ ok: true, gig: created });
  } catch (err) {
    next(err);
  }
});

gigsRoutes.put("/admin/gigs/:id", requireAdmin, async (req, res, next) => {
  try {
    const gigId = decodeURIComponent(String(req.params.id));
    const data = req.body || {};
    const gig = await updateGig(gigId, {
      ...data,
      title: data.title !== undefined ? clean(data.title, 200) : undefined,
      poster: data.poster !== undefined ? clean(data.poster, 120) : undefined,
      description: data.description !== undefined ? clean(data.description, 2000) : undefined,
      imageUrl:
        data.imageUrl !== undefined || data.image_url !== undefined
          ? clean(data.imageUrl || data.image_url, 800)
          : undefined,
      location: data.location !== undefined ? clean(data.location, 120) : undefined,
      duration: data.duration !== undefined ? clean(data.duration, 80) : undefined,
    });
    if (!gig) throw new CustomerSafeError("Not found", 404);
    await cacheDel(...gigCacheKeys);
    res.json({ ok: true, gig });
  } catch (err) {
    next(err);
  }
});

gigsRoutes.delete("/admin/gigs/:id", requireAdmin, async (req, res, next) => {
  try {
    const gigId = decodeURIComponent(String(req.params.id));
    await deleteGig(gigId);
    await cacheDel(...gigCacheKeys);
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});
