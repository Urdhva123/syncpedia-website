import type { Request } from "express";

/** Best-effort client IP (trusts first X-Forwarded-For hop when present). */
export function extractClientIp(req: Pick<Request, "ip" | "headers" | "socket">): string {
  const xf = req.headers["x-forwarded-for"];
  if (typeof xf === "string" && xf.trim()) {
    return xf.split(",")[0]!.trim().slice(0, 80);
  }
  if (Array.isArray(xf) && xf[0]) {
    return String(xf[0]).split(",")[0]!.trim().slice(0, 80);
  }
  const realIp = req.headers["x-real-ip"];
  if (typeof realIp === "string" && realIp.trim()) {
    return realIp.trim().slice(0, 80);
  }
  const socketIp = req.socket?.remoteAddress || "";
  return String(req.ip || socketIp || "unknown").slice(0, 80);
}
