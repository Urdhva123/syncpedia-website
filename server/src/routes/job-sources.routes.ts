import { Router } from "express";
import { requireAdmin } from "../middleware/auth.js";
import { clean } from "../utils/clean.js";
import { CustomerSafeError } from "../utils/customer-safe-error.js";
import { cacheDel } from "../cache/cache.js";
import { jobCacheKeys } from "../cache/keys.js";
import { createJob, newId } from "../repositories/prisma-store.js";
import {
  deleteJobSource,
  listJobSources,
  listScrapedListings,
  runScrapePass,
  updateScrapedListing,
  upsertJobSource,
} from "../repositories/job-sources.js";

export const jobSourcesRoutes = Router();

jobSourcesRoutes.get("/admin/job-sources", requireAdmin, (_req, res) => {
  res.json({ ok: true, sources: listJobSources() });
});

jobSourcesRoutes.post("/admin/job-sources", requireAdmin, (req, res, next) => {
  try {
    const data = req.body || {};
    const name = clean(data.name, 120);
    const url = clean(data.url, 400);
    if (!name || !url) throw new CustomerSafeError("Name and URL required", 400);
    const source = upsertJobSource({
      id: data.id ? clean(data.id, 80) : undefined,
      name,
      url,
      kind: clean(data.kind || "manual", 40) as "careers-page" | "rss" | "partner-feed" | "manual",
      active: data.active !== false,
      notes: clean(data.notes, 500),
      scrapeHow: clean(data.scrapeHow, 800),
    });
    res.status(201).json({ ok: true, source });
  } catch (err) {
    next(err);
  }
});

jobSourcesRoutes.delete("/admin/job-sources/:id", requireAdmin, (req, res) => {
  deleteJobSource(decodeURIComponent(String(req.params.id)));
  res.json({ ok: true });
});

jobSourcesRoutes.get("/admin/scraped-jobs", requireAdmin, (req, res) => {
  const status = typeof req.query.status === "string" ? req.query.status : undefined;
  res.json({ ok: true, listings: listScrapedListings(status) });
});

jobSourcesRoutes.post("/admin/scraped-jobs/run", requireAdmin, (req, res) => {
  const sourceId = req.body?.sourceId ? clean(req.body.sourceId, 80) : undefined;
  const result = runScrapePass(sourceId || undefined);
  res.json({
    ok: true,
    added: result.added.length,
    sources: result.sources,
    listings: listScrapedListings(),
  });
});

jobSourcesRoutes.post("/admin/scraped-jobs/:id/assign", requireAdmin, async (req, res, next) => {
  try {
    const id = decodeURIComponent(String(req.params.id));
    const listing = listScrapedListings().find((l) => l.id === id);
    if (!listing) throw new CustomerSafeError("Listing not found", 404);
    if (listing.status === "assigned" && listing.assignedJobId) {
      res.json({ ok: true, listing, jobId: listing.assignedJobId });
      return;
    }

    const jobId = `partner-${newId()}`;
    const job = await createJob({
      id: jobId,
      title: listing.title,
      type: listing.type || "Opportunity",
      openings: 1,
      pay: listing.pay || "Role-based",
      incentives: listing.company ? `Via ${listing.company}` : "Partner listing",
      duration: "As posted",
      location: listing.location || "India",
      badge: "Partner",
      accent: "blue",
      active: true,
      highlights: [
        listing.summary || "Partner opportunity reviewed by Syncpedia admin",
        ...(listing.tags || []).slice(0, 3),
      ],
      about: `${listing.summary || ""}\n\nSource: ${listing.sourceName}. Apply URL: ${listing.url}`.trim(),
      requirements: ["Complete related Syncpedia roadmap courses where possible", "Strong communication"],
      perks: ["Visible on student roadmap jobs", "Admin-reviewed listing"],
      updatedAt: new Date().toISOString(),
    });
    await cacheDel(...jobCacheKeys);

    const updated = updateScrapedListing(id, {
      status: "assigned",
      assignedJobId: job.id,
    });
    res.json({ ok: true, listing: updated, job });
  } catch (err) {
    next(err);
  }
});

jobSourcesRoutes.post("/admin/scraped-jobs/:id/status", requireAdmin, (req, res, next) => {
  try {
    const id = decodeURIComponent(String(req.params.id));
    const status = clean(req.body?.status, 20) as "pending" | "approved" | "rejected" | "assigned";
    if (!["pending", "approved", "rejected"].includes(status)) {
      throw new CustomerSafeError("Invalid status", 400);
    }
    const updated = updateScrapedListing(id, { status });
    if (!updated) throw new CustomerSafeError("Listing not found", 404);
    res.json({ ok: true, listing: updated });
  } catch (err) {
    next(err);
  }
});
