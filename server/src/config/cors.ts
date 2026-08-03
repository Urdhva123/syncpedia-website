import type { Request } from "express";
import { getEnv } from "./env.js";

/** Origins that must never be reflected (VA H2). */
const BLOCKED_ORIGINS = new Set(["null", "undefined"]);

/** Resolve Access-Control-Allow-Origin the same way as legacy apps-api. */
export function allowOrigin(req: Request): string | null {
  const { CORS_ORIGINS } = getEnv();
  const allowed = CORS_ORIGINS.filter((o) => o && !BLOCKED_ORIGINS.has(o));
  const origin = String(req.headers.origin || "");
  if (BLOCKED_ORIGINS.has(origin)) return null;
  if (allowed.includes("*")) return origin || "*";
  if (!origin) return allowed[0] || "*";
  return allowed.includes(origin) ? origin : null;
}
