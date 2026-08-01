/**
 * Optional Troy (Jarvis OS) proxy for Syncpedia Master / Career Coach chats.
 * When TROY_API_BASE is unset, callers should fall back to local roadmap / polish.
 */
import { getEnv } from "../../config/env.js";
import { getAgent, isCareerHandoffIntent, type AgentDef } from "./pack.js";

export type TroyChatResult = {
  ok: boolean;
  agentId: string;
  answer: string;
  handed_off?: boolean;
  source: "troy" | "unavailable";
  error?: string;
  raw?: unknown;
};

function troyBase(): string {
  return String(getEnv().TROY_API_BASE || "")
    .trim()
    .replace(/\/$/, "");
}

export function troyConfigured(): boolean {
  return Boolean(troyBase());
}

export async function troyHealth(): Promise<{
  configured: boolean;
  ok: boolean;
  base: string;
  detail?: string;
}> {
  const base = troyBase();
  if (!base) {
    return { configured: false, ok: false, base: "", detail: "TROY_API_BASE unset" };
  }
  try {
    const res = await fetch(`${base}/`, {
      method: "GET",
      signal: AbortSignal.timeout(5000),
    });
    return {
      configured: true,
      ok: res.ok || res.status < 500,
      base,
      detail: `HTTP ${res.status}`,
    };
  } catch (err: any) {
    return {
      configured: true,
      ok: false,
      base,
      detail: err?.message || "unreachable",
    };
  }
}

export async function troyChat(opts: {
  agent: "syncpedia-master" | "career-coach" | "auto";
  message: string;
  context?: unknown;
}): Promise<TroyChatResult> {
  const base = troyBase();
  const message = String(opts.message || "").trim();
  if (!message) {
    return {
      ok: false,
      agentId: "",
      answer: "Something went wrong. Please try again shortly.",
      source: "unavailable",
      error: "empty_message",
    };
  }

  let agent: AgentDef | undefined =
    opts.agent === "auto"
      ? getAgent(isCareerHandoffIntent(message) ? "career-coach" : "syncpedia-master")
      : getAgent(opts.agent);

  // Master still owns auto handoff when Troy master endpoint is used
  if (opts.agent === "auto" && isCareerHandoffIntent(message)) {
    agent = getAgent("syncpedia-master"); // Master hands off inside Troy
  }

  if (!agent) {
    return {
      ok: false,
      agentId: "",
      answer: "Something went wrong. Please try again shortly.",
      source: "unavailable",
      error: "unknown_agent",
    };
  }

  if (!base) {
    return {
      ok: false,
      agentId: agent.troyAgentId,
      answer: "Something went wrong. Please try again shortly.",
      source: "unavailable",
      error: "troy_unconfigured",
    };
  }

  const { TROY_API_TOKEN } = getEnv();
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (TROY_API_TOKEN) headers.Authorization = `Bearer ${TROY_API_TOKEN}`;

  try {
    const res = await fetch(`${base}${agent.troyChatPath}`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        message,
        question: message,
        context: opts.context,
      }),
      signal: AbortSignal.timeout(60_000),
    });
    const data = (await res.json().catch(() => ({}))) as any;
    if (!res.ok) {
      return {
        ok: false,
        agentId: agent.troyAgentId,
        answer: "Something went wrong. Please try again shortly.",
        source: "troy",
        error: `http_${res.status}`,
        raw: data,
      };
    }
    const answer = String(data.answer || data.brief || data.spoken || "").trim();
    return {
      ok: true,
      agentId: agent.troyAgentId,
      answer: answer || "Something went wrong. Please try again shortly.",
      handed_off: data.handed_off === true,
      source: "troy",
      raw: data,
    };
  } catch (err: any) {
    return {
      ok: false,
      agentId: agent.troyAgentId,
      answer: "Something went wrong. Please try again shortly.",
      source: "unavailable",
      error: err?.message || "fetch_failed",
    };
  }
}
