import type { Request } from "express";
import { getEnv } from "./env.js";

/** Resolve Access-Control-Allow-Origin the same way as legacy apps-api. */
export function allowOrigin(req: Request): string | null {
  const { CORS_ORIGINS } = getEnv();
  const origin = String(req.headers.origin || "");
  if (CORS_ORIGINS.includes("*")) return origin || "*";
  if (!origin) return CORS_ORIGINS[0] || "*";
  return CORS_ORIGINS.includes(origin) ? origin : null;
}
