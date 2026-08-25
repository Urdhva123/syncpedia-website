import { timingSafeEqual } from "node:crypto";
import type { RequestHandler } from "express";
import { getEnv } from "../config/env.js";
import { resolveStudentAuth } from "../session/session.service.js";
import { extractTurnstileToken } from "../schemas/turnstile.schema.js";
import { isTurnstileEnabled, verifyTurnstileToken } from "../services/turnstile.service.js";
import { clean } from "../utils/clean.js";
import { CustomerSafeError } from "../utils/customer-safe-error.js";

function clientIp(req: {
  ip?: string;
  headers: Record<string, unknown>;
  socket?: { remoteAddress?: string };
}): string | undefined {
  const xf = req.headers["x-forwarded-for"];
  if (typeof xf === "string" && xf.trim()) return xf.split(",")[0]!.trim();
  return req.ip || req.socket?.remoteAddress;
}

function keysMatch(a: string, b: string): boolean {
  const ba = Buffer.from(a);
  const bb = Buffer.from(b);
  if (ba.length !== bb.length) return false;
  return timingSafeEqual(ba, bb);
}

/**
 * Gate create-order:
 * - Trusted community server (X-Payments-Internal-Key), OR
 * - Signed-in student (Bearer), OR
 * - Valid Turnstile token when Turnstile is configured
 */
export const requirePaymentCreateAuth: RequestHandler = async (req, _res, next) => {
  try {
    const env = getEnv();
    const internal = String(req.headers["x-payments-internal-key"] || "").trim();
    if (env.PAYMENTS_INTERNAL_KEY && internal && keysMatch(internal, env.PAYMENTS_INTERNAL_KEY)) {
      (req as { paymentAuth?: string }).paymentAuth = "internal";
      return next();
    }

    const header = String(req.headers.authorization || "");
    const token = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
    const email = clean(req.headers["x-student-email"] || req.body?.email, 200).toLowerCase();
    if (token && email) {
      const auth = await resolveStudentAuth(token, email);
      if (auth) {
        (req as { student?: { email: string }; paymentAuth?: string }).student = {
          email: auth.email,
        };
        (req as { paymentAuth?: string }).paymentAuth = "student";
        return next();
      }
    }

    if (isTurnstileEnabled()) {
      const turnstileToken = extractTurnstileToken(req.body);
      if (!turnstileToken) {
        throw new CustomerSafeError("Sign in or complete verification to start payment.", 401);
      }
      await verifyTurnstileToken(turnstileToken, clientIp(req));
      (req as { paymentAuth?: string }).paymentAuth = "turnstile";
      return next();
    }

    throw new CustomerSafeError("Sign in required to start payment.", 401);
  } catch (err) {
    next(err);
  }
};
