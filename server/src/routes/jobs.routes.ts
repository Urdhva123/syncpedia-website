import { Router } from "express";
import { requireAdmin } from "../middleware/auth.js";
import { clean } from "../utils/clean.js";
import { CustomerSafeError } from "../utils/customer-safe-error.js";
import { cacheDel, cacheGetOrSet } from "../cache/cache.js";
import { jobCacheKeys, keys } from "../cache/keys.js";
import {
  createJob,
  deleteJob,
  listJobs,
  newId,
  updateJob,
} from "../repositories/prisma-store.js";

export const jobsRoutes = Router();

jobsRoutes.get("/jobs", async (_req, res, next) => {
  try {
    const jobs = await cacheGetOrSet(keys.jobsPublic(), () => listJobs(false));
    res.json({ ok: true, jobs });
  } catch (err) {
    next(err);
  }
});

jobsRoutes.get("/admin/jobs", requireAdmin, async (_req, res, next) => {
  try {
    const jobs = await cacheGetOrSet(keys.jobsAdmin(), () => listJobs(true));
    res.json({ ok: true, jobs });
  } catch (err) {
    next(err);
  }
});

jobsRoutes.post("/admin/jobs", requireAdmin, async (req, res, next) => {
  try {
    const data = req.body || {};
    const job = {
      id: clean(data.id || `job-${newId()}`, 80),
      title: clean(data.title, 120),
      type: clean(data.type, 60),
      openings: Number(data.openings) || 1,
      pay: clean(data.pay, 80),
      incentives: clean(data.incentives, 120),
      duration: clean(data.duration, 80),
      location: clean(data.location || "Madhapur, Hyderabad · Syncpedia", 120),
      badge: clean(data.badge || "Open", 40),
      accent: clean(data.accent || "orange", 20),
      active: data.active !== false,
      highlights: Array.isArray(data.highlights)
        ? data.highlights.map((h: unknown) => clean(h, 200)).filter(Boolean)
        : [],
      about: clean(data.about, 800),
      requirements: Array.isArray(data.requirements)
        ? data.requirements.map((h: unknown) => clean(h, 200)).filter(Boolean)
        : [],
      perks: Array.isArray(data.perks)
        ? data.perks.map((h: unknown) => clean(h, 200)).filter(Boolean)
        : [],
      updatedAt: new Date().toISOString(),
    };
    if (!job.title) throw new CustomerSafeError("title required", 400);
    const created = await createJob(job);
    await cacheDel(...jobCacheKeys);
    res.status(201).json({ ok: true, job: created });
  } catch (err) {
    next(err);
  }
});

jobsRoutes.put("/admin/jobs/:id", requireAdmin, async (req, res, next) => {
  try {
    const jobId = decodeURIComponent(String(req.params.id));
    const data = req.body || {};
    const job = await updateJob(jobId, {
      ...data,
      title: data.title !== undefined ? clean(data.title, 120) : undefined,
    });
    if (!job) throw new CustomerSafeError("Not found", 404);
    await cacheDel(...jobCacheKeys);
    res.json({ ok: true, job });
  } catch (err) {
    next(err);
  }
});

jobsRoutes.delete("/admin/jobs/:id", requireAdmin, async (req, res, next) => {
  try {
    const jobId = decodeURIComponent(String(req.params.id));
    await deleteJob(jobId);
    await cacheDel(...jobCacheKeys);
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});
