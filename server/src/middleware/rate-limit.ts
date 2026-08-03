import type { RequestHandler } from "express";
import { keys } from "../cache/keys.js";
import { getRedis } from "../cache/redis.js";

type Bucket = number[];
const memoryBuckets = new Map<string, Bucket>();

const MESSAGES: Record<string, string> = {
  applications: "Too many applications. Try later.",
  thumbnail: "Too many thumbnail requests.",
  adminGoogle: "Too many login attempts.",
  studentGoogle: "Too many login attempts.",
  studentProfile: "Too many profile updates. Try later.",
  leads: "Too many events",
  leadsPageview: "Too many events",
  createOrder: "Too many payment attempts.",
  verifyPayment: "Too many payment checks. Try later.",
  myCourses: "Too many course lookups. Try later.",
  roadmap: "Too many roadmap requests. Try later.",
};

function memoryLimit(ip: string, name: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  const k = `${name}:${ip}`;
  const arr = (memoryBuckets.get(k) || []).filter((t) => now - t < windowMs);
  if (arr.length >= limit) return false;
  arr.push(now);
  memoryBuckets.set(k, arr);
  return true;
}

/**
 * Named rate limiters — Redis fixed-window when available, in-memory fallback otherwise.
 * Limits/windows match legacy apps-api behavior.
 */
export function createRateLimiter(name: string, limit: number, windowMs: number): RequestHandler {
  return async (req, res, next) => {
    try {
      const ip = req.ip || req.socket.remoteAddress || "unknown";
      const redis = getRedis();
      if (redis) {
        try {
          const k = keys.rateLimit(name, ip);
          const n = await redis.incr(k);
          if (n === 1) await redis.pexpire(k, windowMs);
          if (n > limit) {
            return res.status(429).json({ ok: false, error: MESSAGES[name] || "Too many requests. Try later." });
          }
          return next();
        } catch {
          /* fall through to memory */
        }
      }
      if (!memoryLimit(ip, name, limit, windowMs)) {
        return res.status(429).json({ ok: false, error: MESSAGES[name] || "Too many requests. Try later." });
      }
      next();
    } catch (err) {
      next(err);
    }
  };
}

export const rateLimiters = {
  applications: createRateLimiter("applications", 8, 10 * 60 * 1000),
  thumbnail: createRateLimiter("thumbnail", 30, 10 * 60 * 1000),
  // Auth: tight enough that a short burst (VA L1) hits 429
  adminGoogle: createRateLimiter("adminGoogle", 8, 15 * 60 * 1000),
  studentGoogle: createRateLimiter("studentGoogle", 8, 15 * 60 * 1000),
  studentProfile: createRateLimiter("studentProfile", 30, 15 * 60 * 1000),
  // Form/CRM leads (excludes high-volume pageview — see leads.routes)
  leads: createRateLimiter("leads", 12, 10 * 60 * 1000),
  leadsPageview: createRateLimiter("leadsPageview", 60, 10 * 60 * 1000),
  createOrder: createRateLimiter("createOrder", 12, 10 * 60 * 1000),
  verifyPayment: createRateLimiter("verifyPayment", 20, 10 * 60 * 1000),
  myCourses: createRateLimiter("myCourses", 40, 10 * 60 * 1000),
  roadmap: createRateLimiter("roadmap", 60, 10 * 60 * 1000),
};
