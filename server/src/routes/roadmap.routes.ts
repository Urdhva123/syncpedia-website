import { Router } from "express";
import { requireStudent } from "../middleware/auth.js";
import { rateLimiters } from "../middleware/rate-limit.js";
import * as roadmapStore from "../repositories/roadmap.js";
import { listPurchasesByEmail } from "../repositories/prisma-store.js";
import { buildPath, hasPurchasedGate, levelComplete } from "../services/roadmap/build-path.js";
import { polishRoadmapCopy } from "../services/roadmap/llm-polish.js";
import { matchTracks } from "../services/roadmap/match-tracks.js";
import {
  getLevel,
  getTrack,
  gradeMockTest,
  listTracksSummary,
  publicMockTest,
  ROADMAP_CHAT_SUGGESTIONS,
  type SelfLevel,
} from "../services/roadmap/taxonomy.js";
import { clean } from "../utils/clean.js";
import { CustomerSafeError } from "../utils/customer-safe-error.js";

export const roadmapRoutes = Router();

const SELF_LEVELS = new Set<SelfLevel>(["beginner", "some", "advanced"]);

function studentEmail(req: any): string {
  return String(req.student?.email || "")
    .trim()
    .toLowerCase();
}

async function ownedSlugsFor(email: string): Promise<string[]> {
  try {
    const purchases = await listPurchasesByEmail(email);
    return purchases
      .map((p: any) => String(p.slug || p.course || "").trim().toLowerCase())
      .filter(Boolean);
  } catch (err) {
    console.error("[roadmap] ownedSlugs", err);
    return [];
  }
}

roadmapRoutes.get("/roadmap/suggestions", requireStudent, (_req, res) => {
  res.json({ ok: true, suggestions: ROADMAP_CHAT_SUGGESTIONS, tracks: listTracksSummary() });
});

roadmapRoutes.post("/roadmap/match", rateLimiters.roadmap, requireStudent, async (req, res, next) => {
  try {
    const email = studentEmail(req);
    const query = clean(req.body?.query, 200);
    if (!query) throw new CustomerSafeError("Tell us the role or skill you’re aiming for.", 400);

    let conversationId = clean(req.body?.conversationId, 64);
    if (conversationId) {
      const existing = await roadmapStore.getConversation(conversationId, email);
      if (!existing) conversationId = "";
    }
    if (!conversationId) {
      const conv = await roadmapStore.createConversation(email);
      conversationId = conv.id;
    }

    await roadmapStore.appendMessage(conversationId, email, "user", { text: query, kind: "match" });

    const matched = matchTracks(query, 5);
    const polished = await polishRoadmapCopy({
      kind: "match",
      baseText: matched.message,
      context: { query, tracks: matched.tracks.map((t) => t.title) },
    });

    const payload = {
      text: polished,
      kind: "tracks" as const,
      exact: matched.exact,
      tracks: matched.tracks,
      promptSelfLevel: false,
    };

    const assistant = await roadmapStore.appendMessage(conversationId, email, "assistant", payload);

    res.json({
      ok: true,
      conversationId,
      message: assistant,
      query: matched.query,
      tracks: matched.tracks,
      exact: matched.exact,
      messageText: polished,
    });
  } catch (err) {
    next(err);
  }
});

roadmapRoutes.post("/roadmap/select", rateLimiters.roadmap, requireStudent, async (req, res, next) => {
  try {
    const email = studentEmail(req);
    const trackId = clean(req.body?.trackId, 80);
    const selfLevelRaw = clean(req.body?.selfLevel, 20) as SelfLevel;
    const selfLevel: SelfLevel = SELF_LEVELS.has(selfLevelRaw) ? selfLevelRaw : "beginner";

    if (!trackId || !getTrack(trackId)) {
      throw new CustomerSafeError("Please pick a career track to continue.", 400);
    }

    let conversationId = clean(req.body?.conversationId, 64);
    if (!conversationId) {
      conversationId = (await roadmapStore.createConversation(email)).id;
    }

    await roadmapStore.upsertEnrollment(email, trackId, selfLevel);
    await roadmapStore.createNotification({
      studentEmail: email,
      type: "roadmap_started",
      title: "Roadmap started",
      body: `You’re on the ${getTrack(trackId)!.title} track. Keep climbing the skill ladder.`,
      href: "/students/dashboard?panel=roadmap-panel",
    });

    const owned = await ownedSlugsFor(email);
    const path = buildPath(trackId, selfLevel, owned);
    if (!path) throw new CustomerSafeError("That track isn’t available right now.", 404);

    const progress = await roadmapStore.listProgress(email, trackId);
    const certificates = await roadmapStore.listCertificates(email, trackId);

    if (path.recommendedCourseSlugs.length) {
      const first = path.recommendedCourseSlugs[0]!;
      await roadmapStore.createNotification({
        studentEmail: email,
        type: "course_recommend",
        title: "Course recommended for your roadmap",
        body: `Explore Syncpedia courses that close skill gaps on your ${path.title} ladder.`,
        href: `/courses/${first}`,
      });
    }

    const baseText = `Great choice — here’s your ${path.title} ladder from Foundations toward Job-ready. Mark tasks done as you go; milestone certificates unlock when a level is complete and you’ve purchased a linked Syncpedia course.`;
    const polished = await polishRoadmapCopy({
      kind: "select",
      baseText,
      context: { trackId, selfLevel, levels: path.levels.map((l) => l.title) },
    });

    await roadmapStore.appendMessage(conversationId, email, "user", {
      text: `Selected ${path.title} · ${selfLevel}`,
      kind: "select",
      trackId,
      selfLevel,
    });

    const assistant = await roadmapStore.appendMessage(conversationId, email, "assistant", {
      text: polished,
      kind: "roadmap",
      roadmap: path,
      progress,
      certificates,
    });

    res.json({
      ok: true,
      conversationId,
      message: assistant,
      roadmap: path,
      progress,
      certificates,
      messageText: polished,
    });
  } catch (err) {
    next(err);
  }
});

roadmapRoutes.get("/roadmap/conversations", requireStudent, async (req, res, next) => {
  try {
    const email = studentEmail(req);
    const list = await roadmapStore.listConversations(email);
    res.json({ ok: true, conversations: list });
  } catch (err) {
    next(err);
  }
});

roadmapRoutes.post("/roadmap/conversations", requireStudent, async (req, res, next) => {
  try {
    const email = studentEmail(req);
    const conv = await roadmapStore.createConversation(email);
    res.json({ ok: true, conversation: conv });
  } catch (err) {
    next(err);
  }
});

roadmapRoutes.get("/roadmap/conversations/:id", requireStudent, async (req, res, next) => {
  try {
    const email = studentEmail(req);
    const id = clean(req.params.id, 64);
    const conv = await roadmapStore.getConversation(id, email);
    if (!conv) throw new CustomerSafeError("Conversation not found.", 404);
    res.json({ ok: true, conversation: conv });
  } catch (err) {
    next(err);
  }
});

roadmapRoutes.post(
  "/roadmap/conversations/:id/messages",
  rateLimiters.roadmap,
  requireStudent,
  async (req, res, next) => {
    try {
      const email = studentEmail(req);
      const id = clean(req.params.id, 64);
      const text = clean(req.body?.text || req.body?.content?.text, 2000);
      if (!text) throw new CustomerSafeError("Message cannot be empty.", 400);
      const msg = await roadmapStore.appendMessage(id, email, "user", { text, kind: "chat" });
      if (!msg) throw new CustomerSafeError("Conversation not found.", 404);

      // Free-text follow-ups re-run match for simplicity
      const matched = matchTracks(text, 5);
      const polished = await polishRoadmapCopy({
        kind: "match",
        baseText: matched.message,
        context: { query: text },
      });
      const assistant = await roadmapStore.appendMessage(id, email, "assistant", {
        text: polished,
        kind: "tracks",
        exact: matched.exact,
        tracks: matched.tracks,
      });

      res.json({ ok: true, message: msg, reply: assistant, tracks: matched.tracks });
    } catch (err) {
      next(err);
    }
  },
);

roadmapRoutes.post("/roadmap/progress", rateLimiters.roadmap, requireStudent, async (req, res, next) => {
  try {
    const email = studentEmail(req);
    const trackId = clean(req.body?.trackId, 80);
    const levelId = clean(req.body?.levelId, 80);
    const taskId = clean(req.body?.taskId, 80);
    const done = Boolean(req.body?.done);

    if (!trackId || !levelId || !taskId) {
      throw new CustomerSafeError("Missing task details.", 400);
    }
    const track = getTrack(trackId);
    if (!track) throw new CustomerSafeError("Track not found.", 404);

    const progressRow = await roadmapStore.setProgress({
      studentEmail: email,
      trackId,
      levelId,
      taskId,
      done,
    });

    const owned = await ownedSlugsFor(email);
    const selfLevelRaw = clean(req.body?.selfLevel, 20) as SelfLevel;
    const selfLevel: SelfLevel = SELF_LEVELS.has(selfLevelRaw) ? selfLevelRaw : "beginner";
    const path = buildPath(trackId, selfLevel, owned);
    const allProgress = await roadmapStore.listProgress(email, trackId);

    let certificate = null as roadmapStore.CertificateRow | null;
    const level = path?.levels.find((l) => l.id === levelId);
    if (done && level && path) {
      const levelProg = allProgress.filter((p) => p.levelId === levelId);
      if (levelComplete(level, levelProg) && hasPurchasedGate(level, owned)) {
        certificate = await roadmapStore.issueCertificate({
          studentEmail: email,
          trackId,
          levelId,
          title: `${track.title} — ${level.title} milestone`,
        });
        if (certificate) {
          await roadmapStore.createNotification({
            studentEmail: email,
            type: "certificate",
            title: "Milestone certificate earned",
            body: certificate.title,
            href: "/students/dashboard?panel=roadmap-panel",
          });
        }
      }
    }

    const polished = await polishRoadmapCopy({
      kind: "progress",
      baseText: certificate
        ? `Nice work — you’ve earned: ${certificate.title}.`
        : done
          ? "Task marked complete. Keep going!"
          : "Task unmarked.",
      context: { trackId, levelId, taskId, done },
    });

    res.json({
      ok: true,
      progress: progressRow,
      allProgress,
      certificate,
      messageText: polished,
      certificates: await roadmapStore.listCertificates(email, trackId),
    });
  } catch (err) {
    next(err);
  }
});

roadmapRoutes.get("/roadmap/certificates", requireStudent, async (req, res, next) => {
  try {
    const email = studentEmail(req);
    const certificates = await roadmapStore.listCertificates(email);
    res.json({ ok: true, certificates });
  } catch (err) {
    next(err);
  }
});

roadmapRoutes.get("/roadmap/notifications", requireStudent, async (req, res, next) => {
  try {
    const email = studentEmail(req);
    const notifications = await roadmapStore.listNotifications(email);
    const unread = notifications.filter((n) => !n.read).length;
    res.json({ ok: true, notifications, unread });
  } catch (err) {
    next(err);
  }
});

roadmapRoutes.patch("/roadmap/notifications", requireStudent, async (req, res, next) => {
  try {
    const email = studentEmail(req);
    const ids = Array.isArray(req.body?.ids)
      ? req.body.ids.map((x: unknown) => clean(x, 64)).filter(Boolean)
      : undefined;
    const count = await roadmapStore.markNotificationsRead(email, ids);
    const notifications = await roadmapStore.listNotifications(email);
    res.json({ ok: true, marked: count, notifications, unread: notifications.filter((n) => !n.read).length });
  } catch (err) {
    next(err);
  }
});

roadmapRoutes.get("/roadmap/mock/:trackId/:levelId", requireStudent, async (req, res, next) => {
  try {
    const email = studentEmail(req);
    const trackId = clean(req.params.trackId, 80);
    const levelId = clean(req.params.levelId, 80);
    const level = getLevel(trackId, levelId);
    if (!level) throw new CustomerSafeError("That ladder level isn’t available.", 404);

    const best = await roadmapStore.bestMockScore(email, trackId, levelId);
    res.json({
      ok: true,
      mock: publicMockTest(level),
      bestScore: best,
    });
  } catch (err) {
    next(err);
  }
});

roadmapRoutes.post(
  "/roadmap/mock/:trackId/:levelId",
  rateLimiters.roadmap,
  requireStudent,
  async (req, res, next) => {
    try {
      const email = studentEmail(req);
      const trackId = clean(req.params.trackId, 80);
      const levelId = clean(req.params.levelId, 80);
      const level = getLevel(trackId, levelId);
      if (!level) throw new CustomerSafeError("That ladder level isn’t available.", 404);

      const rawAnswers = Array.isArray(req.body?.answers) ? req.body.answers : [];
      const answers = rawAnswers
        .map((a: any) => ({
          questionId: clean(a?.questionId, 80),
          selectedIndex: Number(a?.selectedIndex),
        }))
        .filter(
          (a: { questionId: string; selectedIndex: number }) =>
            a.questionId && Number.isFinite(a.selectedIndex),
        );

      if (!answers.length) {
        throw new CustomerSafeError("Please answer the mock questions before submitting.", 400);
      }

      const graded = gradeMockTest(level, answers);
      const attempt = await roadmapStore.saveMockAttempt({
        studentEmail: email,
        trackId,
        levelId,
        mockId: level.mockTest.id,
        score: graded.score,
        passed: graded.passed,
        answers,
      });

      const best = await roadmapStore.bestMockScore(email, trackId, levelId);

      res.json({
        ok: true,
        score: graded.score,
        passed: graded.passed,
        correctCount: graded.correctCount,
        total: graded.total,
        attemptId: attempt.id,
        bestScore: best,
      });
    } catch (err) {
      next(err);
    }
  },
);
