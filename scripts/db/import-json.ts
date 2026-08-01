/**
 * One-shot import of data/private/*.json into Postgres (Prisma).
 * Idempotent: skips rows whose primary keys already exist.
 *
 * Usage: npm run db:import-json
 */
import fs from "node:fs";
import path from "node:path";
import { loadDotEnv } from "../../server/src/config/env.ts";
import { getPrisma, isPrismaConfigured, disconnectPrisma } from "../../server/src/db/prisma.ts";

const ROOT = process.cwd();
const DATA = path.join(ROOT, "data", "private");

function readJsonFile<T>(name: string, fallback: T): T {
  const p = path.join(DATA, name);
  if (!fs.existsSync(p)) return fallback;
  try {
    return JSON.parse(fs.readFileSync(p, "utf8")) as T;
  } catch {
    return fallback;
  }
}

async function main() {
  loadDotEnv();
  if (!isPrismaConfigured()) {
    console.error("DATABASE_URL not set — abort");
    process.exit(1);
  }
  const prisma = getPrisma();
  const summary: Record<string, number> = {};

  const jobs = readJsonFile<any[]>("jobs.json", []);
  for (const j of jobs) {
    await prisma.job.upsert({
      where: { id: j.id },
      create: {
        id: j.id,
        title: j.title,
        type: j.type || "",
        openings: j.openings || 1,
        pay: j.pay || "",
        incentives: j.incentives || "",
        duration: j.duration || "",
        location: j.location || "",
        badge: j.badge || "Open",
        accent: j.accent || "orange",
        active: j.active !== false,
        highlights: j.highlights || [],
        about: j.about || "",
        requirements: j.requirements || [],
        perks: j.perks || [],
        updatedAt: j.updatedAt ? new Date(j.updatedAt) : new Date(),
      },
      update: {},
    });
  }
  summary.jobs = jobs.length;

  const reels = readJsonFile<any[]>("reels.json", []);
  for (const r of reels) {
    await prisma.reel.upsert({
      where: { id: r.id },
      create: {
        id: r.id,
        name: r.name,
        handle: r.handle || "@syncpedia.technologies",
        url: r.url || "",
        thumbnail: r.thumbnail || "",
        active: r.active !== false,
        updatedAt: new Date(),
      },
      update: {},
    });
  }
  summary.reels = reels.length;

  const pages = readJsonFile<Record<string, any>>("pageviews.json", {});
  for (const p of Object.values(pages)) {
    await prisma.pageview.upsert({
      where: { page: p.page },
      create: {
        page: p.page,
        views: p.views || 0,
        lastSeen: p.lastSeen ? new Date(p.lastSeen) : null,
      },
      update: {
        views: p.views || 0,
        lastSeen: p.lastSeen ? new Date(p.lastSeen) : null,
      },
    });
  }
  summary.pageviews = Object.keys(pages).length;

  const apps = readJsonFile<any[]>("applications.json", []);
  for (const a of apps) {
    await prisma.application.upsert({
      where: { id: a.id },
      create: {
        id: a.id,
        jobId: a.jobId,
        jobTitle: a.jobTitle,
        fullName: a.fullName,
        phone: a.phone,
        email: a.email,
        city: a.city,
        dob: a.dob,
        gender: a.gender,
        qualification: a.qualification,
        college: a.college,
        year: a.year || "",
        availableFrom: a.availableFrom,
        durationPref: a.durationPref,
        workMode: a.workMode,
        motivation: a.motivation,
        experience: a.experience || "",
        portfolio: a.portfolio || "",
        emergency: a.emergency,
        relocate: Boolean(a.relocate),
        consent: a.consent !== false,
        status: a.status || "New",
        createdAt: new Date(a.createdAt),
        updatedAt: a.updatedAt ? new Date(a.updatedAt) : null,
        updatedBy: a.updatedBy || null,
        ipHash: a.ipHash || null,
      },
      update: {},
    });
  }
  summary.applications = apps.length;

  const purchases = readJsonFile<any[]>("purchases.json", []);
  for (const p of purchases) {
    await prisma.purchase.upsert({
      where: { paymentId: p.paymentId },
      create: {
        id: p.id,
        email: p.email,
        name: p.name || "",
        slug: p.slug,
        title: p.title || "",
        orderId: p.orderId,
        paymentId: p.paymentId,
        amount: p.amount,
        currency: p.currency || "INR",
        status: p.status || "paid",
        createdAt: new Date(p.createdAt),
      },
      update: {},
    });
  }
  summary.purchases = purchases.length;

  const leads = readJsonFile<any[]>("leads.json", []);
  for (const l of leads) {
    await prisma.lead.upsert({
      where: { id: l.id },
      create: {
        id: l.id,
        type: l.type,
        source: l.source || "",
        name: l.name || "",
        email: l.email || "",
        phone: l.phone || "",
        jobId: l.jobId || "",
        jobTitle: l.jobTitle || "",
        intent: l.intent || "",
        course: l.course || "",
        details: l.details ?? undefined,
        utm: l.utm ?? undefined,
        referrer: l.referrer || "",
        userAgent: l.userAgent || "",
        status: l.status || null,
        paymentId: l.paymentId || null,
        createdAt: new Date(l.createdAt),
      },
      update: {},
    });
  }
  summary.leads = leads.length;

  const counts = {
    jobs: await prisma.job.count(),
    reels: await prisma.reel.count(),
    pageviews: await prisma.pageview.count(),
    applications: await prisma.application.count(),
    purchases: await prisma.purchase.count(),
    leads: await prisma.lead.count(),
  };

  console.log("IMPORT_SUMMARY", JSON.stringify({ imported: summary, dbCounts: counts }));
  await disconnectPrisma();
}

main().catch(async (err) => {
  console.error(err);
  await disconnectPrisma().catch(() => {});
  process.exit(1);
});
