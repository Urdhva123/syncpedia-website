import Redis from "ioredis";
import { getEnv } from "../config/env.js";

let client: Redis | null = null;
let connecting = false;
let lastErrorAt = 0;

export function isRedisConfigured(): boolean {
  return Boolean(String(getEnv().REDIS_URL || "").trim());
}

/** Returns a live Redis client, or null if unavailable (callers must fall back). */
export function getRedis(): Redis | null {
  if (!isRedisConfigured()) return null;
  if (client) return client;
  if (connecting) return null;

  connecting = true;
  try {
    const url = getEnv().REDIS_URL;
    client = new Redis(url, {
      maxRetriesPerRequest: 1,
      enableReadyCheck: true,
      lazyConnect: false,
      connectTimeout: 3000,
    });
    client.on("error", (err) => {
      const now = Date.now();
      if (now - lastErrorAt > 30_000) {
        console.error("[redis]", err.message);
        lastErrorAt = now;
      }
    });
    client.on("connect", () => {
      console.log("Redis connected.");
    });
  } catch (err) {
    console.error("[redis] failed to create client", err);
    client = null;
  } finally {
    connecting = false;
  }
  return client;
}

export async function redisPing(): Promise<boolean> {
  const r = getRedis();
  if (!r) return false;
  try {
    return (await r.ping()) === "PONG";
  } catch {
    return false;
  }
}

export async function disconnectRedis(): Promise<void> {
  if (client) {
    await client.quit().catch(() => client?.disconnect());
    client = null;
  }
}
