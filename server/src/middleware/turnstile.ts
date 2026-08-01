import type { RequestHandler } from "express";
import { extractTurnstileToken } from "../schemas/turnstile.schema.js";
import {
  isTurnstileEnabled,
  verifyTurnstileToken,
} from "../services/turnstile.service.js";

function clientIp(req: { ip?: string; headers: Record<string, unknown> }): string | undefined {
  const xf = req.headers["x-forwarded-for"];
  if (typeof xf === "string" && xf.trim()) return xf.split(",")[0]!.trim();
  return req.ip;
}

/** Require a valid Turnstile token when keys are configured. */
export const requireTurnstile: RequestHandler = async (req, _res, next) => {
  try {
    if (!isTurnstileEnabled()) return next();
    const token = extractTurnstileToken(req.body);
    await verifyTurnstileToken(token, clientIp(req));
    next();
  } catch (err) {
    next(err);
  }
};

/**
 * For /api/leads: only enforce Turnstile on high-value form types
 * (contact / job_apply). Pageviews and light analytics stay open.
 */
export const requireTurnstileForLeadTypes = (
  types: readonly string[],
): RequestHandler => {
  const set = new Set(types);
  return async (req, _res, next) => {
    try {
      if (!isTurnstileEnabled()) return next();
      const type = String(req.body?.type || "");
      if (!set.has(type)) return next();
      const token = extractTurnstileToken(req.body);
      await verifyTurnstileToken(token, clientIp(req));
      next();
    } catch (err) {
      next(err);
    }
  };
};
