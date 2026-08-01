/**
 * Syncpedia agent training pack — load / list / save markdown docs.
 * Canonical folder: docs/agent-training/ (repo root).
 * Optional overrides: server/data/agents/ (admin edits land here first).
 */
import fs from "node:fs";
import path from "node:path";
import { ROOT } from "../../config/env.js";

export const AGENT_PACK_DIR = path.join(ROOT, "docs", "agent-training");
export const AGENT_OVERRIDE_DIR = path.join(ROOT, "server", "data", "agents");

export const AGENT_PACK_FILES = [
  "00-TROY-SYNCEDIA-CONSTITUTION.md",
  "01-SYNCEDIA-MASTER.md",
  "02-CAREER-COACH.md",
  "03-SITE-KNOWLEDGE.md",
  "04-TRAINING-INSTRUCTIONS.md",
  "SYNCEDIA-AGENT-BUNDLE.md",
  "README.md",
  "TROY-OWNER-NOTES.md",
] as const;

export type AgentPackFile = (typeof AGENT_PACK_FILES)[number];

export const EDITABLE_PACK_FILES: AgentPackFile[] = [
  "01-SYNCEDIA-MASTER.md",
  "02-CAREER-COACH.md",
  "03-SITE-KNOWLEDGE.md",
  "04-TRAINING-INSTRUCTIONS.md",
  "SYNCEDIA-AGENT-BUNDLE.md",
  "TROY-OWNER-NOTES.md",
];

const AGENTS = [
  {
    id: "syncpedia-master",
    name: "Syncpedia",
    role: "master",
    promptFile: "01-SYNCEDIA-MASTER.md" as AgentPackFile,
    knowledgeFile: "03-SITE-KNOWLEDGE.md" as AgentPackFile,
    troyAgentId: "agent.website.syncpedia.head",
    troyChatPath: "/api/troy/syncpedia/chat",
  },
  {
    id: "career-coach",
    name: "Syncpedia Career Coach",
    role: "child",
    parentId: "syncpedia-master",
    promptFile: "02-CAREER-COACH.md" as AgentPackFile,
    knowledgeFile: "03-SITE-KNOWLEDGE.md" as AgentPackFile,
    troyAgentId: "agent.website.syncpedia.career_coach",
    troyChatPath: "/api/troy/syncpedia/career-coach/chat",
  },
] as const;

export type AgentDef = (typeof AGENTS)[number];

export function listAgents(): AgentDef[] {
  return [...AGENTS];
}

export function getAgent(id: string): AgentDef | undefined {
  return AGENTS.find((a) => a.id === id);
}

function ensureOverrideDir(): void {
  if (!fs.existsSync(AGENT_OVERRIDE_DIR)) {
    fs.mkdirSync(AGENT_OVERRIDE_DIR, { recursive: true });
  }
}

function resolvePath(file: string): { path: string; source: "override" | "pack" } {
  const override = path.join(AGENT_OVERRIDE_DIR, file);
  if (fs.existsSync(override)) return { path: override, source: "override" };
  return { path: path.join(AGENT_PACK_DIR, file), source: "pack" };
}

export function isAllowedPackFile(file: string): file is AgentPackFile {
  return (AGENT_PACK_FILES as readonly string[]).includes(file);
}

export function isEditablePackFile(file: string): boolean {
  return (EDITABLE_PACK_FILES as readonly string[]).includes(file);
}

export function readPackFile(file: string): {
  ok: boolean;
  file: string;
  content: string;
  source: "override" | "pack" | "missing";
  bytes: number;
  mtime: string | null;
} {
  if (!isAllowedPackFile(file)) {
    return { ok: false, file, content: "", source: "missing", bytes: 0, mtime: null };
  }
  const resolved = resolvePath(file);
  try {
    if (!fs.existsSync(resolved.path)) {
      return { ok: false, file, content: "", source: "missing", bytes: 0, mtime: null };
    }
    const content = fs.readFileSync(resolved.path, "utf8");
    const st = fs.statSync(resolved.path);
    return {
      ok: true,
      file,
      content,
      source: resolved.source,
      bytes: Buffer.byteLength(content, "utf8"),
      mtime: st.mtime.toISOString(),
    };
  } catch {
    return { ok: false, file, content: "", source: "missing", bytes: 0, mtime: null };
  }
}

export function writePackOverride(file: string, content: string): {
  ok: boolean;
  error?: string;
  path?: string;
} {
  if (!isEditablePackFile(file)) {
    return { ok: false, error: "File is not editable" };
  }
  if (typeof content !== "string" || content.length > 500_000) {
    return { ok: false, error: "Invalid content" };
  }
  try {
    ensureOverrideDir();
    const target = path.join(AGENT_OVERRIDE_DIR, file);
    fs.writeFileSync(target, content, "utf8");
    return { ok: true, path: target };
  } catch (err: any) {
    return { ok: false, error: err?.message || "Write failed" };
  }
}

export function listPackStatus(): {
  file: string;
  editable: boolean;
  exists: boolean;
  source: "override" | "pack" | "missing";
  bytes: number;
  mtime: string | null;
}[] {
  return AGENT_PACK_FILES.map((file) => {
    const r = readPackFile(file);
    return {
      file,
      editable: isEditablePackFile(file),
      exists: r.ok,
      source: r.source,
      bytes: r.bytes,
      mtime: r.mtime,
    };
  });
}

/** Extract system prompt body (text after first ---) when present. */
export function extractPromptBody(markdown: string): string {
  const idx = markdown.indexOf("\n---\n");
  if (idx >= 0) return markdown.slice(idx + 5).trim();
  const idx2 = markdown.indexOf("\n---\r\n");
  if (idx2 >= 0) return markdown.slice(idx2 + 6).trim();
  return markdown.trim();
}

export function loadMasterSystemPrompt(): string {
  const r = readPackFile("01-SYNCEDIA-MASTER.md");
  return r.ok ? extractPromptBody(r.content) : "";
}

export function loadCareerCoachSystemPrompt(): string {
  const r = readPackFile("02-CAREER-COACH.md");
  return r.ok ? extractPromptBody(r.content) : "";
}

export function loadSiteKnowledge(): string {
  const r = readPackFile("03-SITE-KNOWLEDGE.md");
  return r.ok ? r.content.trim() : "";
}

/** Simple career-handoff detector (mirrors Troy training pack routing). */
export function isCareerHandoffIntent(text: string): boolean {
  const t = String(text || "").toLowerCase();
  if (!t) return false;
  if (
    /\b(career\s+track|learning\s+ladder|what\s+to\s+learn\s+next|job-?ready|future\s+roadmap|build\s+(my\s+)?(roadmap|ladder)|what\s+career|career\s+should\s+i)\b/i.test(
      t,
    )
  ) {
    return true;
  }
  if (/\b(want to become|become a|career in)\b/i.test(t)) return true;
  if (/\bi want\s+(an?\s+)?(ai|ml|data|frontend|backend|full-?stack)\b/i.test(t)) return true;
  if (/\b(guarantee|package|lpa|salary)\b/i.test(t) && /\b(job|career|hire|placement)\b/i.test(t)) {
    return true;
  }
  if (/\bfresher\b/i.test(t) && /\b(react|ai|data|career|job)\b/i.test(t)) return true;
  return false;
}
