import type { RequestHandler } from "express";
import { getAdminSession, resolveStudentAuth } from "../session/session.service.js";
import { clean } from "../utils/clean.js";

export const requireAdmin: RequestHandler = async (req, res, next) => {
  try {
    const header = String(req.headers.authorization || "");
    const token = header.startsWith("Bearer ") ? header.slice(7) : "";
    const session = await getAdminSession(token);
    if (!session) {
      return res.status(401).json({ ok: false, error: "Unauthorized" });
    }
    (req as any).admin = session;
    (req as any).adminToken = token;
    next();
  } catch (err) {
    next(err);
  }
};

export const requireStudent: RequestHandler = async (req, res, next) => {
  try {
    const header = String(req.headers.authorization || "");
    const token = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
    const email = clean(
      req.headers["x-student-email"] || req.body?.email || req.query?.email,
      200,
    ).toLowerCase();
    const auth = await resolveStudentAuth(token, email);
    if (!auth) {
      return res.status(401).json({ ok: false, error: "Please sign in again." });
    }
    (req as any).student = { email: auth.email, token: auth.token, legacy: auth.legacy };
    next();
  } catch (err) {
    next(err);
  }
};
