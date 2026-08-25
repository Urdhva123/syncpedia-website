import path from "node:path";
import fs from "node:fs";
import { z } from "zod";

const ROOT = path.resolve(__dirname, "../../..");

/** Load repo-root .env into process.env (same behavior as legacy apps-api.js). */
export function loadDotEnv(): void {
  const envPath = path.join(ROOT, ".env");
  try {
    const text = fs.readFileSync(envPath, "utf8");
    for (const raw of text.split("\n")) {
      const line = raw.trim();
      if (!line || line.startsWith("#")) continue;
      const eq = line.indexOf("=");
      if (eq < 1) continue;
      const key = line.slice(0, eq).trim();
      let val = line.slice(eq + 1).trim();
      if (
        (val.startsWith('"') && val.endsWith('"')) ||
        (val.startsWith("'") && val.endsWith("'"))
      ) {
        val = val.slice(1, -1);
      }
      // Prefer .env for CORS / Meta so shared/.env updates apply after pm2 restart
      // even when an older value is baked into the PM2 process dump.
      if (
        process.env[key] === undefined ||
        key === "APPS_CORS_ORIGIN" ||
        key.startsWith("META_")
      ) {
        process.env[key] = val;
      }
    }
  } catch {
    /* optional in some deploys */
  }
}

const envSchema = z.object({
  SITE_URL: z.string().default("https://www.syncpedia.in"),
  APPS_API_PORT: z.coerce.number().default(8790),
  SEO_API_PORT: z.coerce.number().default(8787),
  SEO_ADMIN_TOKEN: z.string().default("syncpedia-seo-dev-token"),
  ADMIN_EMAIL: z.string().default("admin@syncpedia.in"),
  /** Extra admin Gmails (comma-separated), merged with ADMIN_EMAIL */
  ADMIN_EMAILS: z.string().default(""),
  APPS_CORS_ORIGIN: z.string().default("*"),
  GOOGLE_CLIENT_ID: z.string().default(""),
  RAZORPAY_KEY_ID: z.string().default(""),
  RAZORPAY_KEY_SECRET: z.string().default(""),
  RAZORPAY_WEBHOOK_SECRET: z.string().default(""),
  LLM_API_URL: z.string().default(""),
  LLM_API_KEY: z.string().default(""),
  LLM_MODEL: z.string().default("gpt-4o-mini"),
  /** Troy / Jarvis OS base (e.g. http://127.0.0.1:5175) for Syncpedia Master / Career Coach */
  TROY_API_BASE: z.string().default(""),
  /** Optional bearer for Troy admin/proxy calls */
  TROY_API_TOKEN: z.string().default(""),
  DATABASE_URL: z.string().default(""),
  REDIS_URL: z.string().default("redis://127.0.0.1:6379"),
  SESSION_TTL_SECONDS: z.coerce.number().default(8 * 60 * 60),
  CACHE_TTL_SECONDS: z.coerce.number().default(60),
  TURNSTILE_SITE_KEY: z.string().default(""),
  TURNSTILE_SECRET_KEY: z.string().default(""),
  NODE_ENV: z.string().default("development"),
  /** AES-256 key: 64-char hex (openssl rand -hex 32) or long passphrase */
  DATA_ENCRYPTION_KEY: z.string().default(""),
  /** Login / security alert recipient (falls back to ADMIN_EMAIL) */
  SECURITY_ALERT_EMAIL: z.string().default(""),
  RESEND_API_KEY: z.string().default(""),
  MAIL_FROM: z.string().default(""),
  SMTP_HOST: z.string().default(""),
  SMTP_PORT: z.string().default("587"),
  SMTP_USER: z.string().default(""),
  SMTP_PASS: z.string().default(""),
  /** When true in production, refuse boot on failed security checks */
  SECURITY_STRICT: z
    .string()
    .default("false")
    .transform((v) => v === "1" || v.toLowerCase() === "true"),
  /** Require Neon/Postgres in production (no JSON-only mode) */
  REQUIRE_DATABASE: z
    .string()
    .default("true")
    .transform((v) => !(v === "0" || v.toLowerCase() === "false")),
  /** Allow legacy deterministic student tokens during migration */
  STUDENT_LEGACY_TOKENS: z
    .string()
    .default("true")
    .transform((v) => !(v === "0" || v.toLowerCase() === "false")),
  /** Meta Pixel (public) + Conversions API token (secret) */
  META_PIXEL_ID: z.string().default("2321403888602996"),
  META_CAPI_ACCESS_TOKEN: z.string().default(""),
  META_CAPI_TEST_EVENT_CODE: z.string().default(""),
  META_CAPI_API_VERSION: z.string().default("v21.0"),
  /** Public read key for community gigs feed */
  GIGS_PUBLIC_API_KEY: z.string().default("pkly_gigs_6f9265a8c9722d94167aa2ada4e9458454ec0136daf5eb2b"),
  /** Shared secret for trusted server→API payment creates (community app). */
  PAYMENTS_INTERNAL_KEY: z.string().default(""),
});

export type Env = z.infer<typeof envSchema> & {
  ROOT: string;
  ADMIN_EMAIL_LC: string;
  ADMIN_EMAILS_LC: Set<string>;
  CORS_ORIGINS: string[];
};

let cached: Env | null = null;

export function getEnv(): Env {
  if (cached) return cached;
  loadDotEnv();
  const parsed = envSchema.parse(process.env);
  const emails = new Set<string>([
    parsed.ADMIN_EMAIL.toLowerCase().trim(),
    ...parsed.ADMIN_EMAILS.split(",")
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean),
  ]);
  cached = {
    ...parsed,
    ROOT,
    ADMIN_EMAIL_LC: parsed.ADMIN_EMAIL.toLowerCase(),
    ADMIN_EMAILS_LC: emails,
    CORS_ORIGINS: parsed.APPS_CORS_ORIGIN.split(",").map((s) => s.trim()).filter(Boolean),
  };
  return cached;
}

export { ROOT };
