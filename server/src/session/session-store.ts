import { getEnv } from "../config/env.js";
import { keys } from "../cache/keys.js";
import { getRedis } from "../cache/redis.js";

export type AdminSession = {
  email: string;
  exp: number;
  role: "admin";
};

export type StudentSession = {
  email: string;
  exp: number;
  role: "student";
};

const adminMemory = new Map<string, AdminSession>();
const studentMemory = new Map<string, StudentSession>();

function ttlSeconds(): number {
  return getEnv().SESSION_TTL_SECONDS;
}

export async function sessionSet(token: string, session: AdminSession): Promise<void> {
  const redis = getRedis();
  const ttl = Math.max(60, Math.floor((session.exp - Date.now()) / 1000) || ttlSeconds());
  if (redis) {
    try {
      await redis.set(keys.adminSession(token), JSON.stringify(session), "EX", ttl);
      adminMemory.delete(token);
      return;
    } catch (err) {
      console.error("[session] redis set failed, using memory fallback", err);
    }
  }
  adminMemory.set(token, session);
}

export async function sessionGet(token: string): Promise<AdminSession | null> {
  if (!token) return null;
  const redis = getRedis();
  if (redis) {
    try {
      const raw = await redis.get(keys.adminSession(token));
      if (!raw) return null;
      const session = JSON.parse(raw) as AdminSession;
      if (!session?.email || session.exp < Date.now()) {
        await redis.del(keys.adminSession(token));
        return null;
      }
      return session;
    } catch (err) {
      console.error("[session] redis get failed, checking memory", err);
    }
  }
  const session = adminMemory.get(token);
  if (!session || session.exp < Date.now()) {
    if (token) adminMemory.delete(token);
    return null;
  }
  return session;
}

export async function sessionDel(token: string): Promise<void> {
  if (!token) return;
  adminMemory.delete(token);
  const redis = getRedis();
  if (redis) {
    try {
      await redis.del(keys.adminSession(token));
    } catch {
      /* ignore */
    }
  }
}

export async function studentSessionSet(token: string, session: StudentSession): Promise<void> {
  const redis = getRedis();
  const ttl = Math.max(60, Math.floor((session.exp - Date.now()) / 1000) || ttlSeconds());
  if (redis) {
    try {
      await redis.set(keys.studentSession(token), JSON.stringify(session), "EX", ttl);
      studentMemory.delete(token);
      return;
    } catch (err) {
      console.error("[session] student redis set failed", err);
    }
  }
  studentMemory.set(token, session);
}

export async function studentSessionGet(token: string): Promise<StudentSession | null> {
  if (!token) return null;
  const redis = getRedis();
  if (redis) {
    try {
      const raw = await redis.get(keys.studentSession(token));
      if (!raw) return null;
      const session = JSON.parse(raw) as StudentSession;
      if (!session?.email || session.exp < Date.now()) {
        await redis.del(keys.studentSession(token));
        return null;
      }
      return session;
    } catch (err) {
      console.error("[session] student redis get failed", err);
    }
  }
  const session = studentMemory.get(token);
  if (!session || session.exp < Date.now()) {
    if (token) studentMemory.delete(token);
    return null;
  }
  return session;
}

export async function studentSessionDel(token: string): Promise<void> {
  if (!token) return;
  studentMemory.delete(token);
  const redis = getRedis();
  if (redis) {
    try {
      await redis.del(keys.studentSession(token));
    } catch {
      /* ignore */
    }
  }
}
