import type { RequestHandler } from "express";

/**
 * Layer 2 — application WAF (cheap pattern shield before business logic).
 * Blocks obvious injection / traversal probes. Real edge WAF still required.
 */
const BLOCK =
  /(\bunion\b.+\bselect\b)|(\bdrop\b.+\btable\b)|(\bsleep\s*\()|(\bbenchmark\s*\()|(\bor\b\s+1\s*=\s*1)|(\/\.\.\/)|(%2e%2e%2f)|(;\s*shutdown)|(<script)|(\bexec\b\s*\()/i;

function haystack(req: { url?: string; originalUrl?: string; query?: unknown; body?: unknown }): string {
  const parts = [req.originalUrl || req.url || ""];
  try {
    parts.push(JSON.stringify(req.query || {}));
  } catch {
    /* ignore */
  }
  // Only scan string-ish body keys, not large resume payloads
  if (req.body && typeof req.body === "object") {
    for (const [k, v] of Object.entries(req.body as Record<string, unknown>)) {
      if (typeof v === "string" && v.length < 2000 && k !== "credential" && k !== "resume") {
        parts.push(v);
      }
    }
  }
  return parts.join("\n");
}

export const appWaf: RequestHandler = (req, res, next) => {
  try {
    if (BLOCK.test(haystack(req))) {
      console.error("[waf] blocked probe", req.method, req.path, req.ip);
      return res.status(403).json({ ok: false, error: "Request blocked." });
    }
    next();
  } catch (err) {
    next(err);
  }
};
