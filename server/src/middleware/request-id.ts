import { randomUUID } from "node:crypto";
import type { RequestHandler } from "express";

export const requestId: RequestHandler = (req, res, next) => {
  const id = String(req.headers["x-request-id"] || randomUUID());
  (req as any).requestId = id;
  res.setHeader("X-Request-Id", id);
  next();
};
