import { getEnv } from "../../config/env.js";
import { loadCareerCoachSystemPrompt } from "../agents/pack.js";

const FALLBACK_CAREER_COACH = `You are Syncpedia Career Coach (Future Roadmap), a child of the Syncpedia website guide.

Rewrite the assistant draft to be warm, concise, and encouraging (max 120 words).
Keep facts intact: track names, levels, tasks, indicative packages, course advice.
Do not invent salaries, courses, certificates, or job guarantees.
Do not mention APIs, env, stacks, or technical errors.
No markdown fences. Customer-safe only.
If the draft is already good, return it lightly polished.`;

/** Career Coach system prompt — prefers docs/agent-training (or admin override). */
export function getCareerCoachSystem(): string {
  const fromPack = loadCareerCoachSystemPrompt();
  if (fromPack && fromPack.length > 80) {
    return (
      fromPack +
      "\n\nTASK: Rewrite the assistant draft to be warm and concise (max 120 words for polish). Keep facts intact. No invented salaries/courses. No markdown fences."
    );
  }
  return FALLBACK_CAREER_COACH;
}

/** @deprecated use getCareerCoachSystem() — kept for callers expecting a constant */
export const CAREER_COACH_SYSTEM = FALLBACK_CAREER_COACH;

/**
 * Optional LLM polish for roadmap assistant copy.
 * No-op (returns input) when LLM_API_URL / LLM_API_KEY are unset.
 */
export async function polishRoadmapCopy(input: {
  kind: "match" | "select" | "progress";
  baseText: string;
  context?: Record<string, unknown>;
}): Promise<string> {
  const base = String(input.baseText || "").trim();
  if (!base) return base;

  const { LLM_API_URL, LLM_API_KEY, LLM_MODEL } = getEnv();
  if (!LLM_API_URL || !LLM_API_KEY) return base;

  try {
    const res = await fetch(LLM_API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${LLM_API_KEY}`,
      },
      body: JSON.stringify({
        model: LLM_MODEL,
        temperature: 0.5,
        messages: [
          {
            role: "system",
            content: getCareerCoachSystem(),
          },
          {
            role: "user",
            content: JSON.stringify({
              kind: input.kind,
              draft: base,
              context: input.context || {},
            }),
          },
        ],
      }),
    });

    if (!res.ok) {
      const text = await res.text().catch(() => "");
      console.error("[roadmap] LLM polish failed", res.status, text.slice(0, 200));
      return base;
    }

    const data = (await res.json()) as any;
    const content = String(
      data.choices?.[0]?.message?.content || data.output_text || data.content || "",
    ).trim();
    return content || base;
  } catch (err) {
    console.error("[roadmap] LLM polish error", err);
    return base;
  }
}
