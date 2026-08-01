import { PrismaClient } from "@prisma/client";
import { getEnv } from "../config/env.js";

let client: PrismaClient | null = null;

/** True when a non-empty DATABASE_URL is configured. */
export function isPrismaConfigured(): boolean {
  try {
    return Boolean(String(getEnv().DATABASE_URL || process.env.DATABASE_URL || "").trim());
  } catch {
    return Boolean(String(process.env.DATABASE_URL || "").trim());
  }
}

/**
 * Lazy Prisma client. Throws a clear error if DATABASE_URL is missing.
 * JSON repositories remain the active persistence path until Stage 5 cutover.
 */
export function getPrisma(): PrismaClient {
  if (!isPrismaConfigured()) {
    throw new Error(
      "DATABASE_URL is not set. JSON repositories remain active. Add a Neon connection string to .env before using Prisma.",
    );
  }
  if (!client) {
    client = new PrismaClient({
      log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
    });
  }
  return client;
}

export async function disconnectPrisma(): Promise<void> {
  if (client) {
    await client.$disconnect();
    client = null;
  }
}
