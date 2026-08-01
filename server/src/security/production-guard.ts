import { getEnv } from "../config/env.js";
import { isPrismaConfigured } from "../db/prisma.js";
import { vaultStatus } from "./field-crypto.js";

/**
 * Layer 0 — production boot gates for trusted data.
 * Refuses silent insecure modes when NODE_ENV=production.
 */
export function assertProductionSecurity(): void {
  const env = getEnv();
  if (env.NODE_ENV !== "production") return;

  const problems: string[] = [];

  if (env.REQUIRE_DATABASE !== false && !isPrismaConfigured()) {
    problems.push("DATABASE_URL required in production (JSON fallback disabled)");
  }
  if (env.SEO_ADMIN_TOKEN === "syncpedia-seo-dev-token" || env.SEO_ADMIN_TOKEN === "change-me-seo-token") {
    problems.push("SEO_ADMIN_TOKEN must be changed from default");
  }
  if (env.APPS_CORS_ORIGIN.trim() === "*") {
    problems.push("APPS_CORS_ORIGIN must not be * in production");
  }
  if (!env.DATA_ENCRYPTION_KEY) {
    console.warn(
      "[security] DATA_ENCRYPTION_KEY unset — PII stored plaintext. Generate: openssl rand -hex 32",
    );
  } else if (!vaultStatus().enabled) {
    problems.push("DATA_ENCRYPTION_KEY invalid");
  }

  if (problems.length) {
    for (const p of problems) console.error(`[security] ${p}`);
    if (env.SECURITY_STRICT) {
      throw new Error(`Production security checks failed (${problems.length}). Fix .env and restart.`);
    }
  } else {
    console.log(
      `[security] multilayer ready · db=${isPrismaConfigured()} · vault=${vaultStatus().enabled}`,
    );
  }
}
