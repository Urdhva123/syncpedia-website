import { Router } from "express";
import { getEnv } from "../config/env.js";
import {
  autoSeoEntry,
  readSeoDb,
  rebuildSeo,
  seoHealth,
  updateSeoEntry,
} from "../services/seo.service.js";

export const seoRoutes = Router();

function requireSeoToken(req: any, res: any, next: any) {
  if (req.headers["x-seo-token"] !== getEnv().SEO_ADMIN_TOKEN) {
    return res.status(401).json({ ok: false, error: "Unauthorized" });
  }
  next();
}

seoRoutes.get("/seo/health", (_req, res) => {
  res.json(seoHealth());
});

seoRoutes.get("/seo", (_req, res) => {
  // Contract: raw DB, no { ok } wrapper
  res.json(readSeoDb());
});

seoRoutes.post("/seo/rebuild", requireSeoToken, (_req, res, next) => {
  try {
    res.json(rebuildSeo());
  } catch (err) {
    next(err);
  }
});

seoRoutes.post("/seo/update", requireSeoToken, (req, res, next) => {
  try {
    res.json(updateSeoEntry(req.body || {}));
  } catch (err) {
    next(err);
  }
});

seoRoutes.post("/seo/auto", requireSeoToken, async (req, res, next) => {
  try {
    res.json(await autoSeoEntry(req.body || {}));
  } catch (err) {
    console.error("SEO API error:", err);
    res.status(500).json({ ok: false, error: "Something went wrong. Please try again shortly." });
  }
});
