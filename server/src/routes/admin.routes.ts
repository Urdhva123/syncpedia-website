import { Router } from "express";
import { requireAdmin } from "../middleware/auth.js";
import { cacheGetOrSet } from "../cache/cache.js";
import { keys } from "../cache/keys.js";
import {
  adminAnalyticsSummary,
  listPurchases,
  marketingSummary,
} from "../repositories/prisma-store.js";
import * as roadmapStore from "../repositories/roadmap.js";
import { getTrack, listTracksSummary, ROADMAP_TRACKS } from "../services/roadmap/taxonomy.js";

export const adminRoutes = Router();

adminRoutes.get("/admin/marketing", requireAdmin, async (_req, res, next) => {
  try {
    const payload = await cacheGetOrSet(keys.marketing(), async () => {
      const data = await marketingSummary();
      const pages = data.pages as any[];
      const topPages = [...pages].sort((a, b) => b.views - a.views).slice(0, 20);
      const lowPages = pages.filter((p) => p.views > 0).sort((a, b) => a.views - b.views).slice(0, 10);
      const byType = data.byType;
      const tips: string[] = [];
      if ((byType.signup || 0) > (byType.job_apply || 0) * 2) {
        tips.push("Many signups vs job applies  -  surface Apply Jobs earlier in the dashboard.");
      }
      if ((byType.contact || 0) < 5) {
        tips.push("Contact leads are low  -  push Troy + WhatsApp CTAs on course pages.");
      }
      if (topPages[0]) {
        tips.push(`Highest traffic: ${topPages[0].page} (${topPages[0].views} views). Improve CTA conversion there.`);
      }
      if (lowPages[0]) {
        tips.push(`Low traffic page: ${lowPages[0].page}. Consider internal links or Instagram promotion.`);
      }
      if (!tips.length) tips.push("Keep feeding Instagram reels and track which job posts convert best.");

      return {
        ok: true as const,
        summary: {
          leads: data.leads.length,
          applications: data.applications.length,
          jobs: data.jobs.length,
          reels: data.reels.length,
          byType,
        },
        topPages,
        lowPages,
        tips,
      };
    }, 30);

    res.json(payload);
  } catch (err) {
    next(err);
  }
});

adminRoutes.get("/admin/analytics", requireAdmin, async (req, res, next) => {
  try {
    const days = Number(req.query.days || 30);
    const cacheKey = keys.analytics(days);
    const payload = await cacheGetOrSet(
      cacheKey,
      async () => ({
        ok: true as const,
        ...(await adminAnalyticsSummary(days)),
      }),
      30,
    );
    res.json(payload);
  } catch (err) {
    next(err);
  }
});

adminRoutes.get("/admin/purchases", requireAdmin, async (_req, res, next) => {
  try {
    const purchases = await listPurchases();
    const paid = purchases.filter((p) => String(p.status || "paid") === "paid");
    const revenueInr = paid.reduce((n, p) => n + Number(p.amount || 0), 0);
    res.json({
      ok: true,
      purchases,
      summary: {
        total: purchases.length,
        paid: paid.length,
        revenueInr,
      },
    });
  } catch (err) {
    next(err);
  }
});

adminRoutes.get("/admin/roadmap/overview", requireAdmin, async (_req, res, next) => {
  try {
    const [enrollments, progress, recentMocks] = await Promise.all([
      roadmapStore.listAllEnrollments(500),
      roadmapStore.listAllProgress(5000),
      roadmapStore.listRecentMockAttempts(40),
    ]);

    const uniqueStudents = new Set(enrollments.map((e) => e.studentEmail));
    const doneCount = progress.filter((p) => p.done).length;
    const progressCompletionPct =
      progress.length > 0 ? Math.round((doneCount / progress.length) * 100) : 0;

    const allMocks = await roadmapStore.listRecentMockAttempts(500);
    const lastMockByStudentTrack = new Map<
      string,
      { score: number; passed: boolean; levelId: string; createdAt: string }
    >();
    for (const m of allMocks) {
      const key = `${m.studentEmail}|${m.trackId}`;
      const prev = lastMockByStudentTrack.get(key);
      if (!prev || m.createdAt > prev.createdAt) {
        lastMockByStudentTrack.set(key, {
          score: m.score,
          passed: m.passed,
          levelId: m.levelId,
          createdAt: m.createdAt,
        });
      }
    }

    const students = enrollments.map((e) => {
      const track = getTrack(e.trackId);
      const trackProgress = progress.filter(
        (p) => p.studentEmail === e.studentEmail && p.trackId === e.trackId,
      );
      const done = trackProgress.filter((p) => p.done).length;
      const total = trackProgress.length;
      const lastMock = lastMockByStudentTrack.get(`${e.studentEmail}|${e.trackId}`);
      return {
        email: e.studentEmail,
        trackId: e.trackId,
        trackTitle: track?.title || e.trackId,
        selfLevel: e.selfLevel,
        selectedAt: e.selectedAt,
        tasksDone: done,
        tasksTotal: total,
        progressPct: total > 0 ? Math.round((done / total) * 100) : 0,
        lastMockScore: lastMock?.score ?? null,
        lastMockPassed: lastMock?.passed ?? null,
        lastMockLevelId: lastMock?.levelId ?? null,
        lastMockAt: lastMock?.createdAt ?? null,
      };
    });

    const catalog = ROADMAP_TRACKS.map((t) => ({
      id: t.id,
      title: t.title,
      tagline: t.tagline,
      levels: t.levels.map((l) => ({
        id: l.id,
        title: l.title,
        designations: l.designations,
        videos: l.videos,
        mockTest: {
          id: l.mockTest.id,
          title: l.mockTest.title,
          passScore: l.mockTest.passScore,
          questionCount: l.mockTest.questions.length,
        },
      })),
    }));

    res.json({
      ok: true,
      summary: {
        enrollments: enrollments.length,
        uniqueStudents: uniqueStudents.size,
        progressCompletionPct,
        mockAttempts: allMocks.length,
        tracks: listTracksSummary().length,
      },
      students,
      recentMocks: recentMocks.map((m) => ({
        id: m.id,
        email: m.studentEmail,
        trackId: m.trackId,
        trackTitle: getTrack(m.trackId)?.title || m.trackId,
        levelId: m.levelId,
        score: m.score,
        passed: m.passed,
        createdAt: m.createdAt,
      })),
      catalog,
    });
  } catch (err) {
    next(err);
  }
});
