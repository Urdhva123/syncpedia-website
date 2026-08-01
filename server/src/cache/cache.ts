import { getEnv } from "../config/env.js";
import { getRedis } from "./redis.js";

type MemoryEntry = { value: string; exp: number };
const memory = new Map<string, MemoryEntry>();

function defaultTtl(): number {
  return getEnv().CACHE_TTL_SECONDS;
}

export async function cacheGet<T>(key: string): Promise<T | null> {
  const redis = getRedis();
  if (redis) {
    try {
      const raw = await redis.get(key);
      if (!raw) return null;
      return JSON.parse(raw) as T;
    } catch {
      /* fall through */
    }
  }
  const hit = memory.get(key);
  if (!hit) return null;
  if (hit.exp < Date.now()) {
    memory.delete(key);
    return null;
  }
  try {
    return JSON.parse(hit.value) as T;
  } catch {
    return null;
  }
}

export async function cacheSet(key: string, value: unknown, ttlSeconds = defaultTtl()): Promise<void> {
  const raw = JSON.stringify(value);
  const redis = getRedis();
  if (redis) {
    try {
      await redis.set(key, raw, "EX", Math.max(1, ttlSeconds));
      return;
    } catch {
      /* fall through */
    }
  }
  memory.set(key, { value: raw, exp: Date.now() + ttlSeconds * 1000 });
}

export async function cacheDel(...keyList: string[]): Promise<void> {
  if (!keyList.length) return;
  const redis = getRedis();
  if (redis) {
    try {
      await redis.del(...keyList);
    } catch {
      /* ignore */
    }
  }
  for (const k of keyList) memory.delete(k);
}

export async function cacheGetOrSet<T>(
  key: string,
  loader: () => Promise<T>,
  ttlSeconds = defaultTtl(),
): Promise<T> {
  const cached = await cacheGet<T>(key);
  if (cached !== null) return cached;
  const value = await loader();
  await cacheSet(key, value, ttlSeconds);
  return value;
}
