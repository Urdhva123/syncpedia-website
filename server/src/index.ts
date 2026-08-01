import http from "node:http";
import type { Server } from "node:http";
import { getRedis, redisPing, disconnectRedis } from "./cache/redis.js";
import { getEnv } from "./config/env.js";
import { createAppsApp, createSeoApp } from "./app.js";
import { ensureDataDir } from "./repositories/json-store.js";
import { disconnectPrisma } from "./db/prisma.js";
import { assertProductionSecurity } from "./security/production-guard.js";

/** `apps` | `seo` | `all` — split so PM2 can cluster Apps without port collisions. */
function apiRole(): "apps" | "seo" | "all" {
  const raw = String(process.env.SYNCPEDIA_API_ROLE || "all").toLowerCase().trim();
  if (raw === "apps" || raw === "seo" || raw === "all") return raw;
  console.warn(`[boot] unknown SYNCPEDIA_API_ROLE=${raw}, using all`);
  return "all";
}

function listen(server: Server, port: number, label: string): Promise<Server> {
  return new Promise((resolve, reject) => {
    server.once("error", reject);
    // Bind all interfaces so Docker/host edge can reach :8790/:8787 (loopback-only caused public 502).
    server.listen(port, () => {
      console.log(`${label} http://127.0.0.1:${port}`);
      resolve(server);
    });
  });
}

async function main(): Promise<void> {
  const env = getEnv();
  assertProductionSecurity();
  const role = apiRole();
  ensureDataDir();

  if (env.REDIS_URL) {
    getRedis();
    const ok = await redisPing();
    console.log(ok ? "Redis ready." : "Redis configured but not reachable — using memory fallbacks.");
  } else {
    console.log("REDIS_URL unset — sessions/rate-limits/cache use memory fallback.");
  }

  const servers: Server[] = [];

  if (role === "apps" || role === "all") {
    const appsServer = http.createServer(createAppsApp());
    await listen(appsServer, env.APPS_API_PORT, "Syncpedia Apps API");
    console.log(`Admin Gmail allowlist (${env.ADMIN_EMAILS_LC.size}): ${[...env.ADMIN_EMAILS_LC].join(", ")}`);
    console.log(
      env.GOOGLE_CLIENT_ID
        ? "Google Client ID loaded."
        : "Set GOOGLE_CLIENT_ID in .env for admin Gmail login.",
    );
    console.log(
      env.RAZORPAY_KEY_ID && env.RAZORPAY_KEY_SECRET
        ? "Razorpay enabled."
        : "Set RAZORPAY_KEY_ID + RAZORPAY_KEY_SECRET for course payments.",
    );
    console.log(
      env.TURNSTILE_SITE_KEY && env.TURNSTILE_SECRET_KEY
        ? "Turnstile verification enabled."
        : "Turnstile keys unset — bot checks soft-disabled.",
    );
    servers.push(appsServer);
  }

  if (role === "seo" || role === "all") {
    const seoServer = http.createServer(createSeoApp());
    await listen(seoServer, env.SEO_API_PORT, "Syncpedia SEO API");
    console.log(`LLM configured: ${Boolean(env.LLM_API_URL && env.LLM_API_KEY)}`);
    servers.push(seoServer);
  }

  console.log(`API role: ${role} (pid ${process.pid})`);

  const shutdown = async (signal: string) => {
    console.log(`Received ${signal}, shutting down…`);
    await Promise.allSettled([disconnectPrisma(), disconnectRedis()]);
    let pending = servers.length;
    if (pending === 0) process.exit(0);
    const done = () => {
      pending -= 1;
      if (pending <= 0) process.exit(0);
    };
    for (const s of servers) s.close(done);
    setTimeout(() => process.exit(1), 10_000).unref();
  };

  process.on("SIGINT", () => {
    void shutdown("SIGINT");
  });
  process.on("SIGTERM", () => {
    void shutdown("SIGTERM");
  });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
