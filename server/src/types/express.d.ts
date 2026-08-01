import type { Express } from "express";

declare global {
  namespace Express {
    interface Request {
      requestId?: string;
      admin?: { email: string; exp: number; role: "admin" };
      rawBody?: Buffer;
    }
  }
}

export {};
