/**
 * Prisma-backed persistence for Syncpedia entities.
 * Active when DATABASE_URL is set; mirrors the legacy JSON shapes
 * so route handlers stay contract-compatible.
 */
import type { Prisma } from "@prisma/client";
import { getPrisma, isPrismaConfigured } from "../db/prisma.js";
import { isAuditLogType } from "../utils/audit-types.js";
import * as json from "./json-store.js";

export { isPrismaConfigured };

function toIso(d: Date | string | null | undefined): string | null {
  if (!d) return null;
  return d instanceof Date ? d.toISOString() : String(d);
}

function appToJson(a: any) {
  return {
    ...a,
    createdAt: toIso(a.createdAt),
    updatedAt: toIso(a.updatedAt),
    submittedAt: toIso(a.submittedAt),
  };
}

function leadToJson(l: any) {
  return {
    ...l,
    createdAt: toIso(l.createdAt),
  };
}

function purchaseToJson(p: any) {
  return {
    ...p,
    createdAt: toIso(p.createdAt),
  };
}

function jobToJson(j: any) {
  return {
    ...j,
    highlights: Array.isArray(j.highlights) ? j.highlights : [],
    requirements: Array.isArray(j.requirements) ? j.requirements : [],
    perks: Array.isArray(j.perks) ? j.perks : [],
    updatedAt: toIso(j.updatedAt),
  };
}

function reelToJson(r: any) {
  return {
    ...r,
    updatedAt: toIso(r.updatedAt),
  };
}

function pageToJson(p: any) {
  return {
    page: p.page,
    views: p.views,
    lastSeen: toIso(p.lastSeen),
  };
}

/* ---------- Applications ---------- */

export async function listApplications(): Promise<any[]> {
  if (!isPrismaConfigured()) return json.readJson("applications.json", []);
  const rows = await getPrisma().application.findMany({ orderBy: { createdAt: "desc" } });
  return rows.map(appToJson);
}

export async function getApplicationById(id: string): Promise<any | null> {
  const key = String(id || "").trim();
  if (!key) return null;
  if (!isPrismaConfigured()) {
    const apps = json.readJson<any[]>("applications.json", []);
    return apps.find((a) => a.id === key) || null;
  }
  try {
    const row = await getPrisma().application.findUnique({ where: { id: key } });
    return row ? appToJson(row) : null;
  } catch (err) {
    console.error("[syncpedia] application getById", err);
    return null;
  }
}

export async function createApplication(record: any): Promise<any> {
  if (!isPrismaConfigured()) {
    const apps = json.readJson<any[]>("applications.json", []);
    apps.unshift(record);
    json.writeJson("applications.json", apps);
    return record;
  }
  const created = await getPrisma().application.create({
    data: {
      id: record.id,
      jobId: record.jobId,
      jobTitle: record.jobTitle,
      fullName: record.fullName,
      phone: record.phone,
      email: record.email,
      city: record.city,
      dob: record.dob,
      gender: record.gender || "",
      qualification: record.qualification,
      college: record.college || "",
      year: record.year || "",
      availableFrom: record.availableFrom || "",
      durationPref: record.durationPref || "",
      workMode: record.workMode || "",
      motivation: record.motivation,
      experience: record.experience || "",
      portfolio: record.portfolio || "",
      emergency: record.emergency || "",
      relocate: Boolean(record.relocate),
      consent: record.consent !== false,
      fieldOfStudy: record.fieldOfStudy || "",
      experienceLevel: record.experienceLevel || "",
      salesBd: Boolean(record.salesBd),
      salesBdNotes: record.salesBdNotes || "",
      resumePath: record.resumePath || "",
      resumeName: record.resumeName || "",
      officeOk: Boolean(record.officeOk),
      joiningDate: record.joiningDate || "",
      expectedPay: record.expectedPay || "",
      hearAbout: record.hearAbout || "",
      status: record.status || "New",
      createdAt: new Date(record.createdAt),
      submittedAt: record.submittedAt ? new Date(record.submittedAt) : new Date(record.createdAt),
      ipHash: record.ipHash || null,
      editHistory: Array.isArray(record.editHistory) ? record.editHistory : [],
    },
  });
  return appToJson(created);
}

export async function updateApplicationStatus(
  id: string,
  status: string,
  updatedBy: string,
  meta?: { surface?: string; hostname?: string; sourceUrl?: string },
): Promise<any | null> {
  const entry = {
    at: new Date().toISOString(),
    by: updatedBy,
    action: "status",
    to: status,
    surface: meta?.surface || "admin",
    hostname: meta?.hostname || "admin.syncpedia.in",
    sourceUrl: meta?.sourceUrl || "https://admin.syncpedia.in/#leads",
  };

  if (!isPrismaConfigured()) {
    const apps = json.readJson<any[]>("applications.json", []);
    const idx = apps.findIndex((a) => a.id === id);
    if (idx < 0) return null;
    const prev = apps[idx].status || "New";
    const history = Array.isArray(apps[idx].editHistory) ? apps[idx].editHistory : [];
    history.push({ ...entry, from: prev });
    apps[idx].status = status;
    apps[idx].updatedAt = new Date().toISOString();
    apps[idx].updatedBy = updatedBy;
    apps[idx].editHistory = history.slice(-50);
    json.writeJson("applications.json", apps);
    return apps[idx];
  }
  try {
    const existing = await getPrisma().application.findUnique({ where: { id } });
    if (!existing) return null;
    const prev = existing.status || "New";
    const history = Array.isArray((existing as any).editHistory)
      ? ([...((existing as any).editHistory as any[])] as any[])
      : [];
    history.push({ ...entry, from: prev });
    try {
      const updated = await getPrisma().application.update({
        where: { id },
        data: {
          status,
          updatedAt: new Date(),
          updatedBy,
          editHistory: history.slice(-50) as Prisma.InputJsonValue,
        },
      });
      return appToJson(updated);
    } catch {
      // Column may not exist yet on older DBs — still update status
      const updated = await getPrisma().application.update({
        where: { id },
        data: { status, updatedAt: new Date(), updatedBy },
      });
      return appToJson({ ...updated, editHistory: history.slice(-50) });
    }
  } catch {
    return null;
  }
}

export async function updateLeadStatus(
  id: string,
  status: string,
  updatedBy: string,
  meta?: { surface?: string; hostname?: string; sourceUrl?: string },
): Promise<any | null> {
  const entry = {
    at: new Date().toISOString(),
    by: updatedBy,
    action: "status",
    to: status,
    surface: meta?.surface || "admin",
    hostname: meta?.hostname || "admin.syncpedia.in",
    sourceUrl: meta?.sourceUrl || "https://admin.syncpedia.in/#leads",
  };

  if (!isPrismaConfigured()) {
    const leads = json.readJson<any[]>("leads.json", []);
    const idx = leads.findIndex((l) => l.id === id);
    if (idx < 0) return null;
    const details = asLeadDetails(leads[idx].details);
    const prev = leads[idx].status || "";
    const history = Array.isArray(details.editHistory) ? (details.editHistory as any[]) : [];
    history.push({ ...entry, from: prev });
    details.editHistory = history.slice(-50);
    leads[idx].status = status;
    leads[idx].details = details;
    json.writeJson("leads.json", leads);
    return leads[idx];
  }
  try {
    const existing = await getPrisma().lead.findUnique({ where: { id } });
    if (!existing) return null;
    const details = asLeadDetails(existing.details);
    const prev = existing.status || "";
    const history = Array.isArray(details.editHistory) ? (details.editHistory as any[]) : [];
    history.push({ ...entry, from: prev });
    details.editHistory = history.slice(-50);
    const updated = await getPrisma().lead.update({
      where: { id },
      data: {
        status,
        details: details as Prisma.InputJsonValue,
      },
    });
    return leadToJson(updated);
  } catch {
    return null;
  }
}

function asLeadDetails(raw: unknown): Record<string, unknown> {
  return raw && typeof raw === "object" && !Array.isArray(raw)
    ? { ...(raw as Record<string, unknown>) }
    : {};
}

export async function findRecentApplication(email: string, jobId: string, withinMs: number): Promise<any | null> {
  const since = new Date(Date.now() - withinMs);
  if (!isPrismaConfigured()) {
    const apps = json.readJson<any[]>("applications.json", []);
    return (
      apps.find(
        (a) =>
          a.email.toLowerCase() === email.toLowerCase() &&
          a.jobId === jobId &&
          Date.now() - new Date(a.createdAt).getTime() < withinMs,
      ) || null
    );
  }
  const row = await getPrisma().application.findFirst({
    where: { email: email.toLowerCase(), jobId, createdAt: { gte: since } },
  });
  return row ? appToJson(row) : null;
}

/* ---------- Leads ---------- */

export async function listLeads(filter?: { type?: string; q?: string }): Promise<any[]> {
  if (!isPrismaConfigured()) {
    let leads = json.readJson<any[]>("leads.json", []);
    if (filter?.type) leads = leads.filter((l) => l.type === filter.type);
    if (filter?.q) {
      const q = filter.q.toLowerCase();
      leads = leads.filter((l) =>
        `${l.name} ${l.email} ${l.phone} ${l.source} ${l.jobTitle} ${l.type}`.toLowerCase().includes(q),
      );
    }
    return leads;
  }
  const where: Prisma.LeadWhereInput = {};
  if (filter?.type) where.type = filter.type;
  if (filter?.q) {
    const q = filter.q;
    where.OR = [
      { name: { contains: q, mode: "insensitive" } },
      { email: { contains: q, mode: "insensitive" } },
      { phone: { contains: q } },
      { source: { contains: q, mode: "insensitive" } },
      { jobTitle: { contains: q, mode: "insensitive" } },
      { type: { contains: q, mode: "insensitive" } },
    ];
  }
  const rows = await getPrisma().lead.findMany({ where, orderBy: { createdAt: "desc" } });
  return rows.map(leadToJson);
}

export async function createLead(lead: any): Promise<any> {
  if (!isPrismaConfigured()) {
    const leads = json.readJson<any[]>("leads.json", []);
    leads.unshift(lead);
    json.writeJson("leads.json", leads.slice(0, 5000));
    return lead;
  }
  const created = await getPrisma().lead.create({
    data: {
      id: lead.id,
      type: lead.type,
      source: lead.source || "",
      name: lead.name || "",
      email: lead.email || "",
      phone: lead.phone || "",
      jobId: lead.jobId || "",
      jobTitle: lead.jobTitle || "",
      intent: lead.intent || "",
      course: lead.course || "",
      details: lead.details ?? undefined,
      utm: lead.utm ?? undefined,
      referrer: lead.referrer || "",
      userAgent: lead.userAgent || "",
      status: lead.status || null,
      paymentId: lead.paymentId || null,
      createdAt: new Date(lead.createdAt),
    },
  });
  // Cap retention loosely (delete oldest beyond 5000)
  const count = await getPrisma().lead.count();
  if (count > 5000) {
    const old = await getPrisma().lead.findMany({
      orderBy: { createdAt: "asc" },
      take: count - 5000,
      select: { id: true },
    });
    if (old.length) {
      await getPrisma().lead.deleteMany({ where: { id: { in: old.map((o) => o.id) } } });
    }
  }
  return leadToJson(created);
}

export async function leadExists(type: string, email: string): Promise<boolean> {
  if (!isPrismaConfigured()) {
    const leads = json.readJson<any[]>("leads.json", []);
    return leads.some((l) => l.type === type && l.email === email);
  }
  const n = await getPrisma().lead.count({ where: { type, email } });
  return n > 0;
}

/* ---------- Pageviews ---------- */

export async function incrementPageview(page: string): Promise<void> {
  if (!isPrismaConfigured()) {
    const pages = json.readJson<Record<string, any>>("pageviews.json", {});
    pages[page] = pages[page] || { page, views: 0, lastSeen: null };
    pages[page].views += 1;
    pages[page].lastSeen = new Date().toISOString();
    json.writeJson("pageviews.json", pages);
    return;
  }
  await getPrisma().pageview.upsert({
    where: { page },
    create: { page, views: 1, lastSeen: new Date() },
    update: { views: { increment: 1 }, lastSeen: new Date() },
  });
}

export async function listPageviews(): Promise<any[]> {
  if (!isPrismaConfigured()) {
    return Object.values(json.readJson<Record<string, any>>("pageviews.json", {}));
  }
  const rows = await getPrisma().pageview.findMany();
  return rows.map(pageToJson);
}

/* ---------- Jobs ---------- */

const DEFAULT_JOBS = () => json.seedJobs();

export async function listJobs(all = false): Promise<any[]> {
  if (!isPrismaConfigured()) {
    const jobs = json.seedJobs();
    return all ? jobs : jobs.filter((j) => j.active !== false);
  }
  const count = await getPrisma().job.count();
  if (count === 0) {
    const defaults = DEFAULT_JOBS();
    for (const j of defaults) {
      await getPrisma().job.create({
        data: {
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
      });
    }
  }
  const rows = await getPrisma().job.findMany({
    where: all ? undefined : { active: true },
    orderBy: { title: "asc" },
  });
  return rows.map(jobToJson);
}

export async function createJob(job: any): Promise<any> {
  if (!isPrismaConfigured()) {
    const jobs = json.seedJobs();
    jobs.unshift(job);
    json.writeJson("jobs.json", jobs);
    return job;
  }
  const created = await getPrisma().job.create({
    data: {
      id: job.id,
      title: job.title,
      type: job.type || "",
      openings: job.openings || 1,
      pay: job.pay || "",
      incentives: job.incentives || "",
      duration: job.duration || "",
      location: job.location || "",
      badge: job.badge || "Open",
      accent: job.accent || "orange",
      active: job.active !== false,
      highlights: job.highlights || [],
      about: job.about || "",
      requirements: job.requirements || [],
      perks: job.perks || [],
      updatedAt: new Date(),
    },
  });
  return jobToJson(created);
}

export async function updateJob(id: string, data: any): Promise<any | null> {
  if (!isPrismaConfigured()) {
    const jobs = json.seedJobs();
    const idx = jobs.findIndex((j) => j.id === id);
    if (idx < 0) return null;
    jobs[idx] = { ...jobs[idx], ...data, id, updatedAt: new Date().toISOString() };
    json.writeJson("jobs.json", jobs);
    return jobs[idx];
  }
  try {
    const existing = await getPrisma().job.findUnique({ where: { id } });
    if (!existing) return null;
    const updated = await getPrisma().job.update({
      where: { id },
      data: {
        title: data.title ?? existing.title,
        type: data.type ?? existing.type,
        openings: data.openings ?? existing.openings,
        pay: data.pay ?? existing.pay,
        incentives: data.incentives ?? existing.incentives,
        duration: data.duration ?? existing.duration,
        location: data.location ?? existing.location,
        badge: data.badge ?? existing.badge,
        accent: data.accent ?? existing.accent,
        active: data.active ?? existing.active,
        highlights: data.highlights ?? (existing.highlights as any),
        about: data.about ?? existing.about,
        requirements: data.requirements ?? (existing.requirements as any),
        perks: data.perks ?? (existing.perks as any),
        updatedAt: new Date(),
      },
    });
    return jobToJson(updated);
  } catch {
    return null;
  }
}

export async function deleteJob(id: string): Promise<void> {
  if (!isPrismaConfigured()) {
    json.writeJson(
      "jobs.json",
      json.seedJobs().filter((j) => j.id !== id),
    );
    return;
  }
  await getPrisma().job.deleteMany({ where: { id } });
}

/* ---------- Gigs (community earn tab, public API) ---------- */

function gigToJson(g: any) {
  return {
    id: g.id,
    community_slug: g.communitySlug || g.community_slug || "",
    title: g.title,
    poster: g.poster || "",
    description: g.description || "",
    image_url: g.imageUrl || g.image_url || "",
    location: g.location || "",
    duration: g.duration || "",
    pay: Number(g.pay || 0),
    coins: Number(g.coins || 0),
    active: g.active !== false,
    created_at: toIso(g.createdAt || g.created_at) || new Date().toISOString(),
    updatedAt: toIso(g.updatedAt),
  };
}

export async function listGigs(all = false): Promise<any[]> {
  if (!isPrismaConfigured()) {
    const gigs = json.readJson<any[]>("gigs.json", []);
    return all ? gigs : gigs.filter((g) => g.active !== false);
  }
  const rows = await getPrisma().gig.findMany({
    where: all ? undefined : { active: true },
    orderBy: { createdAt: "desc" },
  });
  return rows.map(gigToJson);
}

export async function getGigById(id: string): Promise<any | null> {
  const all = await listGigs(true);
  return all.find((g) => g.id === id) ?? null;
}

export async function createGig(gig: any): Promise<any> {
  const row = {
    id: gig.id,
    communitySlug: gig.communitySlug || gig.community_slug || "",
    title: gig.title,
    poster: gig.poster || "",
    description: gig.description || "",
    imageUrl: gig.imageUrl || gig.image_url || "",
    location: gig.location || "",
    duration: gig.duration || "",
    pay: Math.max(0, Math.floor(Number(gig.pay) || 0)),
    coins: Math.max(0, Math.floor(Number(gig.coins) || 0)),
    active: gig.active !== false,
    createdAt: new Date(),
    updatedAt: new Date(),
  };
  if (!isPrismaConfigured()) {
    const gigs = json.readJson<any[]>("gigs.json", []);
    const mapped = gigToJson(row);
    gigs.unshift(mapped);
    json.writeJson("gigs.json", gigs);
    return mapped;
  }
  const created = await getPrisma().gig.create({ data: row });
  return gigToJson(created);
}

export async function updateGig(id: string, data: any): Promise<any | null> {
  if (!isPrismaConfigured()) {
    const gigs = json.readJson<any[]>("gigs.json", []);
    const idx = gigs.findIndex((g) => g.id === id);
    if (idx < 0) return null;
    gigs[idx] = { ...gigs[idx], ...data, id, updatedAt: new Date().toISOString() };
    json.writeJson("gigs.json", gigs);
    return gigs[idx];
  }
  try {
    const existing = await getPrisma().gig.findUnique({ where: { id } });
    if (!existing) return null;
    const updated = await getPrisma().gig.update({
      where: { id },
      data: {
        title: data.title ?? existing.title,
        poster: data.poster ?? existing.poster,
        description: data.description ?? existing.description,
        imageUrl: data.imageUrl ?? data.image_url ?? existing.imageUrl,
        location: data.location ?? existing.location,
        duration: data.duration ?? existing.duration,
        pay: data.pay !== undefined ? Math.max(0, Math.floor(Number(data.pay) || 0)) : existing.pay,
        coins: data.coins !== undefined ? Math.max(0, Math.floor(Number(data.coins) || 0)) : existing.coins,
        communitySlug: data.communitySlug ?? data.community_slug ?? existing.communitySlug,
        active: data.active ?? existing.active,
        updatedAt: new Date(),
      },
    });
    return gigToJson(updated);
  } catch {
    return null;
  }
}

export async function deleteGig(id: string): Promise<void> {
  if (!isPrismaConfigured()) {
    json.writeJson(
      "gigs.json",
      json.readJson<any[]>("gigs.json", []).filter((g) => g.id !== id),
    );
    return;
  }
  await getPrisma().gig.deleteMany({ where: { id } });
}

/* ---------- Reels ---------- */

export async function listReels(all = false): Promise<any[]> {
  if (!isPrismaConfigured()) {
    const reels = json.seedReels();
    return all ? reels : reels.filter((r) => r.active !== false);
  }
  const count = await getPrisma().reel.count();
  if (count === 0) {
    const defaults = json.seedReels();
    for (const r of defaults) {
      await getPrisma().reel.create({
        data: {
          id: r.id,
          name: r.name,
          handle: r.handle || "@syncpedia.technologies",
          url: r.url || "",
          thumbnail: r.thumbnail || "",
          active: r.active !== false,
          updatedAt: new Date(),
        },
      });
    }
  }
  const rows = await getPrisma().reel.findMany({
    where: all ? undefined : { active: true },
    orderBy: { updatedAt: "desc" },
  });
  return rows.map(reelToJson);
}

export async function createReel(reel: any): Promise<any> {
  if (!isPrismaConfigured()) {
    const reels = json.seedReels();
    reels.unshift(reel);
    json.writeJson("reels.json", reels);
    return reel;
  }
  const created = await getPrisma().reel.create({
    data: {
      id: reel.id,
      name: reel.name,
      handle: reel.handle || "@syncpedia.technologies",
      url: reel.url || "",
      thumbnail: reel.thumbnail || "",
      active: reel.active !== false,
      updatedAt: new Date(),
    },
  });
  return reelToJson(created);
}

export async function updateReel(id: string, data: any): Promise<any | null> {
  if (!isPrismaConfigured()) {
    const reels = json.seedReels();
    const idx = reels.findIndex((r) => r.id === id);
    if (idx < 0) return null;
    reels[idx] = { ...reels[idx], ...data, id, updatedAt: new Date().toISOString() };
    json.writeJson("reels.json", reels);
    return reels[idx];
  }
  try {
    const updated = await getPrisma().reel.update({
      where: { id },
      data: {
        ...("name" in data ? { name: data.name } : {}),
        ...("handle" in data ? { handle: data.handle } : {}),
        ...("url" in data ? { url: data.url } : {}),
        ...("thumbnail" in data ? { thumbnail: data.thumbnail } : {}),
        ...("active" in data ? { active: data.active } : {}),
        updatedAt: new Date(),
      },
    });
    return reelToJson(updated);
  } catch {
    return null;
  }
}

export async function deleteReel(id: string): Promise<void> {
  if (!isPrismaConfigured()) {
    json.writeJson(
      "reels.json",
      json.seedReels().filter((r) => r.id !== id),
    );
    return;
  }
  await getPrisma().reel.deleteMany({ where: { id } });
}

/* ---------- Purchases ---------- */

export async function listPurchasesByEmail(email: string): Promise<any[]> {
  if (!isPrismaConfigured()) {
    return json
      .readJson<any[]>("purchases.json", [])
      .filter((p) => p.email === email && p.status === "paid");
  }
  const rows = await getPrisma().purchase.findMany({
    where: { email, status: "paid" },
    orderBy: { createdAt: "desc" },
  });
  return rows.map(purchaseToJson);
}

export async function createPurchase(record: any): Promise<any> {
  if (!isPrismaConfigured()) {
    const purchases = json.readJson<any[]>("purchases.json", []);
    const existing = purchases.find((p) => p.paymentId && p.paymentId === record.paymentId);
    if (existing) return existing;
    purchases.unshift(record);
    json.writeJson("purchases.json", purchases.slice(0, 10000));
    return record;
  }
  const existing = await getPrisma().purchase.findUnique({ where: { paymentId: record.paymentId } });
  if (existing) return purchaseToJson(existing);
  const created = await getPrisma().purchase.create({
    data: {
      id: record.id,
      email: record.email,
      name: record.name || "",
      slug: record.slug,
      title: record.title || "",
      orderId: record.orderId,
      paymentId: record.paymentId,
      amount: record.amount,
      currency: record.currency || "INR",
      status: record.status || "paid",
      createdAt: new Date(record.createdAt),
    },
  });
  return purchaseToJson(created);
}

export async function findPurchaseByPaymentId(paymentId: string): Promise<any | null> {
  if (!isPrismaConfigured()) {
    return json.readJson<any[]>("purchases.json", []).find((p) => p.paymentId === paymentId) || null;
  }
  const row = await getPrisma().purchase.findUnique({ where: { paymentId } });
  return row ? purchaseToJson(row) : null;
}

export async function listPurchases(): Promise<any[]> {
  if (!isPrismaConfigured()) {
    return json
      .readJson<any[]>("purchases.json", [])
      .slice()
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }
  const rows = await getPrisma().purchase.findMany({ orderBy: { createdAt: "desc" } });
  return rows.map(purchaseToJson);
}

export async function listApplicationsByEmail(email: string): Promise<any[]> {
  const needle = String(email || "").toLowerCase();
  if (!needle) return [];
  if (!isPrismaConfigured()) {
    return json
      .readJson<any[]>("applications.json", [])
      .filter((a) => String(a.email || "").toLowerCase() === needle)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }
  const rows = await getPrisma().application.findMany({
    where: { email: needle },
    orderBy: { createdAt: "desc" },
  });
  return rows.map(appToJson);
}

/* ---------- Marketing helpers ---------- */

export async function marketingSummary() {
  const [leads, applications, jobs, reels, pages] = await Promise.all([
    listLeads(),
    listApplications(),
    listJobs(true),
    listReels(true),
    listPageviews(),
  ]);
  const byType = leads.reduce((acc: Record<string, number>, l) => {
    acc[l.type] = (acc[l.type] || 0) + 1;
    return acc;
  }, {});
  return {
    leads,
    applications,
    jobs: jobs.filter((j) => j.active !== false),
    reels: reels.filter((r) => r.active !== false),
    pages,
    byType,
  };
}

function dayKey(iso: string | Date | null | undefined): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function lastNDays(n: number): string[] {
  const out: string[] = [];
  const now = new Date();
  for (let i = n - 1; i >= 0; i -= 1) {
    const d = new Date(now);
    d.setHours(12, 0, 0, 0);
    d.setDate(d.getDate() - i);
    out.push(dayKey(d)!);
  }
  return out;
}

function countByKey(rows: any[], getKey: (row: any) => string, limit = 12): { label: string; value: number }[] {
  const map = new Map<string, number>();
  for (const row of rows) {
    const key = cleanLabel(getKey(row));
    if (!key) continue;
    map.set(key, (map.get(key) || 0) + 1);
  }
  return [...map.entries()]
    .map(([label, value]) => ({ label, value }))
    .sort((a, b) => b.value - a.value)
    .slice(0, limit);
}

function cleanLabel(raw: unknown): string {
  const s = String(raw || "").trim();
  return s || "unknown";
}

function seriesFromDates(
  rows: any[],
  days: string[],
  getDate: (row: any) => string | Date | null | undefined,
  getAmount?: (row: any) => number,
): { date: string; count: number; amount: number }[] {
  const counts = new Map(days.map((d) => [d, { count: 0, amount: 0 }]));
  for (const row of rows) {
    const key = dayKey(getDate(row));
    if (!key || !counts.has(key)) continue;
    const bucket = counts.get(key)!;
    bucket.count += 1;
    bucket.amount += getAmount ? getAmount(row) : 0;
  }
  return days.map((date) => ({
    date,
    count: counts.get(date)!.count,
    amount: counts.get(date)!.amount,
  }));
}

export async function adminAnalyticsSummary(days = 30) {
  const windowDays = Math.min(90, Math.max(7, Number(days) || 30));
  const dayKeys = lastNDays(windowDays);
  const since = new Date();
  since.setDate(since.getDate() - (windowDays - 1));
  since.setHours(0, 0, 0, 0);
  const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;

  const [allLeads, applications, jobs, reels, pages, purchases] = await Promise.all([
    listLeads(),
    listApplications(),
    listJobs(true),
    listReels(true),
    listPageviews(),
    listPurchases(),
  ]);

  // CRM leads only — login audit / security alerts live under Access log
  const leads = allLeads.filter(
    (l) => !isAuditLogType(l.type) && l.type !== "pageview" && l.type !== "mentor_apply",
  );

  let students: any[] = [];
  try {
    const { listStudentProfiles } = await import("./student-profiles.js");
    students = await listStudentProfiles();
  } catch (err) {
    console.error("[admin analytics] students", err);
  }

  const paid = purchases.filter((p) => String(p.status || "paid") === "paid");
  const activeJobs = jobs.filter((j) => j.active !== false);
  const activeReels = reels.filter((r) => r.active !== false);
  const pageViewTotal = pages.reduce((n: number, p: any) => n + Number(p.views || 0), 0);

  const inWindow = (iso: string) => {
    const t = new Date(iso).getTime();
    return !Number.isNaN(t) && t >= since.getTime();
  };

  const leadsWindow = leads.filter((l) => inWindow(l.createdAt));
  const appsWindow = applications.filter((a) => inWindow(a.createdAt));
  const purchasesWindow = paid.filter((p) => inWindow(p.createdAt));

  const revenueInr = paid.reduce((n, p) => n + Number(p.amount || 0), 0);
  const revenueWindow = purchasesWindow.reduce((n, p) => n + Number(p.amount || 0), 0);

  return {
    rangeDays: windowDays,
    kpis: {
      leadsTotal: leads.length,
      leads7d: leads.filter((l) => new Date(l.createdAt).getTime() >= weekAgo).length,
      leadsWindow: leadsWindow.length,
      appsTotal: applications.length,
      apps7d: applications.filter((a) => new Date(a.createdAt).getTime() >= weekAgo).length,
      appsWindow: appsWindow.length,
      studentsTotal: students.length,
      studentsComplete: students.filter((s) => s.complete).length,
      purchasesTotal: paid.length,
      revenueInr,
      revenueWindow,
      activeJobs: activeJobs.length,
      reels: activeReels.length,
      pageViews: pageViewTotal,
      hired: applications.filter((a) => a.status === "Hired").length,
    },
    series: {
      leadsDaily: seriesFromDates(leads, dayKeys, (r) => r.createdAt).map(({ date, count }) => ({
        date,
        count,
      })),
      appsDaily: seriesFromDates(applications, dayKeys, (r) => r.createdAt).map(({ date, count }) => ({
        date,
        count,
      })),
      revenueDaily: seriesFromDates(paid, dayKeys, (r) => r.createdAt, (r) => Number(r.amount || 0)).map(
        ({ date, count, amount }) => ({ date, count, amount }),
      ),
    },
    breakdowns: {
      leadsByType: countByKey(leads, (l) => l.type),
      leadsBySource: countByKey(leads, (l) => l.source || l.referrer || "direct"),
      appsByStatus: countByKey(applications, (a) => a.status || "New"),
      appsByJob: countByKey(applications, (a) => a.jobTitle),
      purchasesByCourse: countByKey(paid, (p) => p.title || p.slug),
      topPages: [...pages]
        .sort((a: any, b: any) => Number(b.views || 0) - Number(a.views || 0))
        .slice(0, 12)
        .map((p: any) => ({ label: String(p.page || "/"), value: Number(p.views || 0) })),
    },
    funnel: [
      { label: "Page views", value: pageViewTotal },
      { label: "Leads", value: leads.length },
      { label: "Applications", value: applications.length },
      { label: "Students", value: students.length },
      { label: "Purchases", value: paid.length },
      { label: "Hired", value: applications.filter((a) => a.status === "Hired").length },
    ],
  };
}

export { newId, toCsv } from "./json-store.js";
