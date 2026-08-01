import helmet from "helmet";
import type { RequestHandler } from "express";

/** Helmet with API-friendly defaults (JSON APIs, not HTML pages). */
export const securityHeaders: RequestHandler = helmet({
  contentSecurityPolicy: false,
  crossOriginEmbedderPolicy: false,
  crossOriginResourcePolicy: { policy: "cross-origin" },
  frameguard: { action: "deny" },
  noSniff: true,
  referrerPolicy: { policy: "no-referrer" },
  hsts: process.env.NODE_ENV === "production" ? undefined : false,
});
