import { z } from "zod";

/** Token field accepted from browser clients (JSON body). */
export const turnstileTokenSchema = z.object({
  turnstileToken: z.string().min(1).optional(),
  "cf-turnstile-response": z.string().min(1).optional(),
});

export function extractTurnstileToken(body: unknown): string {
  if (!body || typeof body !== "object") return "";
  const b = body as Record<string, unknown>;
  const a = typeof b.turnstileToken === "string" ? b.turnstileToken.trim() : "";
  const c =
    typeof b["cf-turnstile-response"] === "string"
      ? b["cf-turnstile-response"].trim()
      : "";
  return a || c;
}
