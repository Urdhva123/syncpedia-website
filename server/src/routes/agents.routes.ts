/**
 * Syncpedia agents API — manage training pack + optional Troy chat proxy.
 *
 * Admin:
 *   GET  /api/admin/agents
 *   GET  /api/admin/agents/pack
 *   GET  /api/admin/agents/pack/:file
 *   PUT  /api/admin/agents/pack/:file
 *   GET  /api/admin/agents/troy/health
 *   POST /api/admin/agents/chat          (test chat via Troy)
 *
 * Public / students (optional Troy-backed guide):
 *   POST /api/agents/chat
 */
import { Router } from "express";
import { requireAdmin } from "../middleware/auth.js";
import { rateLimiters } from "../middleware/rate-limit.js";
import { clean } from "../utils/clean.js";
import { CustomerSafeError } from "../utils/customer-safe-error.js";
import {
  isAllowedPackFile,
  listAgents,
  listPackStatus,
  loadCareerCoachSystemPrompt,
  loadMasterSystemPrompt,
  loadSiteKnowledge,
  readPackFile,
  writePackOverride,
} from "../services/agents/pack.js";
import { troyChat, troyConfigured, troyHealth } from "../services/agents/troy-client.js";

export const agentsRoutes = Router();

agentsRoutes.get("/admin/agents", requireAdmin, (_req, res) => {
  res.json({
    ok: true,
    agents: listAgents(),
    pack: listPackStatus(),
    troy: { configured: troyConfigured() },
    prompts: {
      masterChars: loadMasterSystemPrompt().length,
      coachChars: loadCareerCoachSystemPrompt().length,
      knowledgeChars: loadSiteKnowledge().length,
    },
  });
});

agentsRoutes.get("/admin/agents/pack", requireAdmin, (_req, res) => {
  res.json({ ok: true, files: listPackStatus() });
});

agentsRoutes.get("/admin/agents/pack/:file", requireAdmin, (req, res) => {
  const file = String(req.params.file || "");
  if (!isAllowedPackFile(file)) {
    return res.status(400).json({ ok: false, error: "Unknown pack file" });
  }
  const doc = readPackFile(file);
  if (!doc.ok) return res.status(404).json({ ok: false, error: "File not found" });
  const { ok: _ok, ...rest } = doc;
  res.json({ ok: true, ...rest });
});

agentsRoutes.put("/admin/agents/pack/:file", requireAdmin, (req, res) => {
  const file = String(req.params.file || "");
  const content = String(req.body?.content ?? "");
  const result = writePackOverride(file, content);
  if (!result.ok) {
    return res.status(400).json({ ok: false, error: result.error || "Save failed" });
  }
  res.json({
    ok: true,
    file,
    path: result.path,
    bytes: Buffer.byteLength(content, "utf8"),
    note: "Saved as server/data/agents override (takes precedence over docs/agent-training).",
  });
});

agentsRoutes.get("/admin/agents/troy/health", requireAdmin, async (_req, res) => {
  const health = await troyHealth();
  res.json({
    ok: true,
    configured: health.configured,
    reachable: health.ok,
    base: health.base,
    detail: health.detail,
  });
});

agentsRoutes.post("/admin/agents/chat", requireAdmin, async (req, res, next) => {
  try {
    const message = clean(req.body?.message || req.body?.question, 2000);
    if (!message) throw new CustomerSafeError("Message required.", 400);
    const agentRaw = String(req.body?.agent || "auto").toLowerCase();
    const agent =
      agentRaw === "career-coach" || agentRaw === "coach"
        ? "career-coach"
        : agentRaw === "syncpedia-master" || agentRaw === "master"
          ? "syncpedia-master"
          : "auto";
    const result = await troyChat({
      agent,
      message,
      context: req.body?.context,
    });
    res.json({
      ok: result.ok,
      agentId: result.agentId,
      answer: result.answer,
      handed_off: result.handed_off,
      source: result.source,
      error: result.error,
    });
  } catch (err) {
    next(err);
  }
});

/** Student / public guide chat — prefers Troy when configured. */
agentsRoutes.post("/agents/chat", rateLimiters.roadmap, async (req, res, next) => {
  try {
    const message = clean(req.body?.message || req.body?.question, 2000);
    if (!message) throw new CustomerSafeError("Message required.", 400);

    if (!troyConfigured()) {
      return res.json({
        ok: true,
        source: "local_hint",
        answer:
          "For career roadmaps, open Future Roadmap in your students dashboard. " +
          "For courses and jobs, visit www.syncpedia.in/courses or Apply for Job.",
        next: "https://students.syncpedia.in",
      });
    }

    const agentRaw = String(req.body?.agent || "auto").toLowerCase();
    const agent =
      agentRaw === "career-coach" || agentRaw === "coach"
        ? "career-coach"
        : agentRaw === "syncpedia-master" || agentRaw === "master"
          ? "syncpedia-master"
          : "auto";

    const result = await troyChat({
      agent,
      message,
      context: req.body?.context,
    });

    res.json({
      ok: result.ok,
      agentId: result.agentId,
      answer: result.answer,
      handed_off: result.handed_off,
      source: result.source,
    });
  } catch (err) {
    next(err);
  }
});

agentsRoutes.get("/agents", (_req, res) => {
  res.json({
    ok: true,
    agents: listAgents().map((a) => ({
      id: a.id,
      name: a.name,
      role: a.role,
      parentId: "parentId" in a ? a.parentId : undefined,
    })),
    troyConfigured: troyConfigured(),
  });
});
