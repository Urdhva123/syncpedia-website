import { Router } from "express";
import { requireAdmin } from "../middleware/auth.js";
import { CustomerSafeError } from "../utils/customer-safe-error.js";
import * as cs from "../repositories/cybersync-store.js";

export const cybersyncRoutes = Router();

function bearer(req: { headers: Record<string, unknown> }) {
  const h = String(req.headers.authorization || "");
  return h.startsWith("Bearer ") ? h.slice(7).trim() : "";
}

cybersyncRoutes.get("/cybersync/cycle", (_req, res, next) => {
  try {
    res.json({ ok: true, cycle: cs.getPublicCycle(), months: cs.listPublishedCycles() });
  } catch (err) {
    next(err);
  }
});

cybersyncRoutes.get("/cybersync/content", (_req, res, next) => {
  try {
    res.json({ ok: true, content: cs.getPublicSiteContent() });
  } catch (err) {
    next(err);
  }
});

cybersyncRoutes.get("/cybersync/leaderboard", (req, res, next) => {
  try {
    const data = cs.getLeaderboard({
      month: String(req.query.month || ""),
      tab: String(req.query.tab || ""),
      state: String(req.query.state || ""),
      college: String(req.query.college || ""),
      q: String(req.query.q || ""),
      limit: Number(req.query.limit) || 50,
    });
    res.json({ ok: true, ...data });
  } catch (err) {
    next(err);
  }
});

cybersyncRoutes.get("/cybersync/colleges", (req, res, next) => {
  try {
    if (String(req.query.board || "") === "1") {
      res.json({
        ok: true,
        ...cs.listPrivateCollegeBoard({
          q: String(req.query.q || ""),
          state: String(req.query.state || ""),
          limit: Number(req.query.limit) || 50,
        }),
      });
      return;
    }
    res.json({ ok: true, colleges: cs.listColleges(String(req.query.q || "")) });
  } catch (err) {
    next(err);
  }
});

cybersyncRoutes.get("/cybersync/colleges/:slug", (req, res, next) => {
  try {
    const data = cs.getCollegeProfile(String(req.params.slug), String(req.query.month || "") || undefined);
    res.json({ ok: true, ...data });
  } catch (err) {
    next(err);
  }
});

cybersyncRoutes.post("/cybersync/colleges/request", (req, res, next) => {
  try {
    const data = cs.requestCollege(req.body || {});
    const body = req.body || {};
    void import("../services/cybersync-leads.js")
      .then(({ mirrorCyberLead }) =>
        mirrorCyberLead({
          type: "cybersync_partner",
          ref: String(data.id || ""),
          name: String(body.contactName || body.collegeName || ""),
          email: String(body.officialEmail || ""),
          phone: String(body.phone || ""),
          course: "CyberSync college partner",
          jobTitle: String(body.collegeName || ""),
          source: "cyber · college partner",
          sourceUrl: "https://cyber.syncpedia.in/colleges/partner",
          extra: {
            collegeName: String(body.collegeName || ""),
            city: String(body.city || ""),
            state: String(body.state || ""),
            university: String(body.university || ""),
          },
        }),
      )
      .catch(() => undefined);
    res.status(201).json(data);
  } catch (err) {
    next(err);
  }
});

cybersyncRoutes.post("/cybersync/register", (req, res, next) => {
  try {
    const data = cs.registerStudent(req.body || {});
    const student = data.student as { id?: string; name?: string; email?: string; collegeName?: string };
    const body = req.body || {};
    void import("../services/cybersync-leads.js")
      .then(({ mirrorCyberLead }) =>
        mirrorCyberLead({
          type: "cybersync_register",
          ref: String(student?.id || ""),
          name: String(student?.name || body.name || ""),
          email: String(student?.email || body.email || ""),
          phone: String(body.phone || ""),
          course: "CyberSync exam",
          jobTitle: String(student?.collegeName || body.collegeName || ""),
          source: "cyber · register",
          sourceUrl: "https://cyber.syncpedia.in/apply",
          extra: {
            collegeName: String(student?.collegeName || body.collegeName || ""),
            degree: String(body.degree || ""),
            branch: String(body.branch || ""),
            year: String(body.year || ""),
            cycleLabel: String((data.cycle as { label?: string } | undefined)?.label || ""),
          },
        }),
      )
      .catch(() => undefined);
    res.status(201).json({ ok: true, ...data });
  } catch (err) {
    next(err);
  }
});

cybersyncRoutes.get("/cybersync/student/me", (req, res, next) => {
  try {
    const token = bearer(req);
    const data = cs.getStudentDashboard(token);
    res.json({ ok: true, ...data });
  } catch (err) {
    next(err);
  }
});

cybersyncRoutes.post("/cybersync/exams/:id/start", (req, res, next) => {
  try {
    const token = bearer(req);
    if (!token) throw new CustomerSafeError("Please register first.", 401);
    const ip = String(req.headers["x-forwarded-for"] || req.socket.remoteAddress || "");
    const preferred = String((req.body as { cycleId?: string })?.cycleId || req.params.id || "").trim();
    const cycleId = preferred === "current" ? "" : preferred;
    const data = cs.startExam(token, ip.slice(0, 80), cycleId);
    res.json({ ok: true, ...data });
  } catch (err) {
    next(err);
  }
});

cybersyncRoutes.get("/cybersync/exams/open", (_req, res, next) => {
  try {
    res.json({ ok: true, openCohorts: cs.listOpenExamCycles() });
  } catch (err) {
    next(err);
  }
});

cybersyncRoutes.post("/cybersync/exams/:id/progress", (req, res, next) => {
  try {
    const token = bearer(req);
    if (!token) throw new CustomerSafeError("Please sign in again.", 401);
    res.json(cs.saveExamProgress(token, req.body || {}));
  } catch (err) {
    next(err);
  }
});

cybersyncRoutes.post("/cybersync/exams/:id/submit", (req, res, next) => {
  try {
    const token = bearer(req);
    if (!token) throw new CustomerSafeError("Please sign in again.", 401);
    const data = cs.submitExam(token);
    res.json({ ok: true, result: data });
  } catch (err) {
    next(err);
  }
});

cybersyncRoutes.get("/cybersync/campus", (_req, res, next) => {
  try {
    res.json({ ok: true, ...cs.getCampusStats() });
  } catch (err) {
    next(err);
  }
});

cybersyncRoutes.get("/admin/cybersync/stats", requireAdmin, (_req, res, next) => {
  try {
    res.json({ ok: true, ...cs.adminStats() });
  } catch (err) {
    next(err);
  }
});

cybersyncRoutes.get("/admin/cybersync/overview", requireAdmin, (_req, res, next) => {
  try {
    res.json({ ok: true, ...cs.adminOverview() });
  } catch (err) {
    next(err);
  }
});

cybersyncRoutes.get("/admin/cybersync/students", requireAdmin, (req, res, next) => {
  try {
    res.json({ ok: true, students: cs.adminListStudents(String(req.query.q || "")) });
  } catch (err) {
    next(err);
  }
});

cybersyncRoutes.get("/admin/cybersync/colleges", requireAdmin, (req, res, next) => {
  try {
    res.json({ ok: true, colleges: cs.listColleges(String(req.query.q || "")) });
  } catch (err) {
    next(err);
  }
});

cybersyncRoutes.get("/admin/cybersync/college-requests", requireAdmin, (_req, res, next) => {
  try {
    res.json({ ok: true, requests: cs.adminListCollegeRequests() });
  } catch (err) {
    next(err);
  }
});

cybersyncRoutes.post("/admin/cybersync/college-requests/:id/resolve", requireAdmin, (req, res, next) => {
  try {
    const actor = String((req as any).admin?.email || "admin");
    const data = cs.adminResolveCollegeRequest(String(req.params.id), req.body || {}, actor);
    res.json({ ok: true, ...data });
  } catch (err) {
    next(err);
  }
});

cybersyncRoutes.get("/admin/cybersync/questions", requireAdmin, (req, res, next) => {
  try {
    res.json({ ok: true, questions: cs.adminListQuestions(String(req.query.q || "")) });
  } catch (err) {
    next(err);
  }
});

cybersyncRoutes.post("/admin/cybersync/questions/:id/status", requireAdmin, (req, res, next) => {
  try {
    const actor = String((req as any).admin?.email || "admin");
    const question = cs.adminSetQuestionStatus(String(req.params.id), String(req.body?.status || ""), actor);
    res.json({ ok: true, question });
  } catch (err) {
    next(err);
  }
});

cybersyncRoutes.post("/admin/cybersync/colleges/:id/status", requireAdmin, (req, res, next) => {
  try {
    const actor = String((req as any).admin?.email || "admin");
    const college = cs.adminSetCollegeStatus(String(req.params.id), String(req.body?.status || ""), actor);
    res.json({ ok: true, college });
  } catch (err) {
    next(err);
  }
});

cybersyncRoutes.get("/admin/cybersync/campus-codes", requireAdmin, (_req, res, next) => {
  try {
    res.json({ ok: true, campusCodes: cs.adminListCampusCodes() });
  } catch (err) {
    next(err);
  }
});

cybersyncRoutes.get("/admin/cybersync/cycles", requireAdmin, (_req, res, next) => {
  try {
    res.json({ ok: true, cycles: cs.adminListCycles() });
  } catch (err) {
    next(err);
  }
});

cybersyncRoutes.post("/admin/cybersync/cycles", requireAdmin, (req, res, next) => {
  try {
    const actor = String((req as any).admin?.email || "admin");
    const cycle = cs.adminUpsertCycle(req.body || {}, actor);
    res.json({ ok: true, cycle });
  } catch (err) {
    next(err);
  }
});

cybersyncRoutes.post("/admin/cybersync/questions", requireAdmin, (req, res, next) => {
  try {
    const actor = String((req as any).admin?.email || "admin");
    const question = cs.adminAddQuestion(req.body || {}, actor);
    res.status(201).json({ ok: true, question });
  } catch (err) {
    next(err);
  }
});

cybersyncRoutes.post("/admin/cybersync/colleges", requireAdmin, (req, res, next) => {
  try {
    const college = cs.upsertVerifiedCollege(req.body || {});
    res.status(201).json({ ok: true, college });
  } catch (err) {
    next(err);
  }
});

cybersyncRoutes.post("/admin/cybersync/leaderboards/publish", requireAdmin, (req, res, next) => {
  try {
    const actor = String((req as any).admin?.email || "admin");
    const cycleId = String(req.body?.cycleId || cs.getPublicCycle().id);
    const snapshot = cs.rebuildSnapshot(cycleId, actor);
    res.json({ ok: true, snapshot });
  } catch (err) {
    next(err);
  }
});

cybersyncRoutes.post("/admin/cybersync/campus-codes", requireAdmin, (req, res, next) => {
  try {
    const actor = String((req as any).admin?.email || "admin");
    const row = cs.adminCreateCampusCode(String(req.body?.collegeId || ""), String(req.body?.cycleId || cs.getPublicCycle().id), actor);
    res.status(201).json({ ok: true, campusCode: row });
  } catch (err) {
    next(err);
  }
});

/** Unified CyberSync leads inbox (registrants + partner requests + CRM mirrors). */
cybersyncRoutes.get("/admin/cybersync/leads", requireAdmin, async (req, res, next) => {
  try {
    const q = String(req.query.q || "").trim().toLowerCase();
    const students = cs.adminListStudents("");
    const requests = cs.adminListCollegeRequests();
    const { listLeads } = await import("../repositories/prisma-store.js");
    const crm = [
      ...(await listLeads({ type: "cybersync_register" })),
      ...(await listLeads({ type: "cybersync_partner" })),
    ].sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));

    const local = [
      ...students.map((s) => ({
        id: `reg-${s.id}`,
        kind: "register" as const,
        name: s.name,
        email: s.email,
        phone: s.phone,
        college: s.collegeName,
        detail: `${s.degree} · ${s.branch} · ${s.year}`,
        status: s.attemptStatus === "none" ? "Registered" : String(s.attemptStatus),
        score: s.score,
        rank: s.rank,
        sourceUrl: "https://cyber.syncpedia.in/apply",
        createdAt: s.createdAt,
      })),
      ...requests.map((r) => ({
        id: `req-${r.id}`,
        kind: "partner" as const,
        name: r.contactName || r.collegeName,
        email: r.officialEmail,
        phone: r.phone,
        college: r.collegeName,
        detail: `${r.city || ""} · ${r.state || ""}`.replace(/^\s*·\s*|\s*·\s*$/g, ""),
        status: r.status,
        score: null as number | null,
        rank: null as number | null,
        sourceUrl: "https://cyber.syncpedia.in/colleges/partner",
        createdAt: r.createdAt,
      })),
    ]
      .filter((row) => {
        if (!q) return true;
        return `${row.name} ${row.email} ${row.phone} ${row.college} ${row.kind} ${row.status}`
          .toLowerCase()
          .includes(q);
      })
      .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));

    res.json({
      ok: true,
      leads: local,
      crmLeads: crm,
      counts: {
        registrants: students.length,
        partners: requests.length,
        crm: crm.length,
      },
    });
  } catch (err) {
    next(err);
  }
});

/** Push existing CyberSync registrants + partner requests into the main Leads CRM. */
cybersyncRoutes.post("/admin/cybersync/leads/sync", requireAdmin, async (_req, res, next) => {
  try {
    const { backfillCyberLeads } = await import("../services/cybersync-leads.js");
    const students = cs.adminListStudents("");
    const requests = cs.adminListCollegeRequests();
    const result = await backfillCyberLeads({
      students: students.map((s) => ({
        id: s.id,
        name: s.name,
        email: s.email,
        phone: s.phone,
        collegeName: s.collegeName,
        degree: s.degree,
        branch: s.branch,
        year: s.year,
        createdAt: s.createdAt,
      })),
      requests: requests.map((r) => ({
        id: r.id,
        collegeName: r.collegeName,
        contactName: r.contactName,
        officialEmail: r.officialEmail,
        phone: r.phone,
        city: r.city,
        state: r.state,
        createdAt: r.createdAt,
      })),
    });
    res.json({ ok: true, ...result });
  } catch (err) {
    next(err);
  }
});

cybersyncRoutes.get("/admin/cybersync/content", requireAdmin, (_req, res, next) => {
  try {
    res.json({ ok: true, content: cs.getPublicSiteContent() });
  } catch (err) {
    next(err);
  }
});

cybersyncRoutes.post("/admin/cybersync/content", requireAdmin, (req, res, next) => {
  try {
    const actor = String((req as any).admin?.email || "admin");
    const content = cs.adminUpdateSiteContent(req.body || {}, actor);
    res.json({ ok: true, content });
  } catch (err) {
    next(err);
  }
});
