import { Router } from "express";
import { getEnv } from "../config/env.js";
import { rateLimiters } from "../middleware/rate-limit.js";
import { requireTurnstile } from "../middleware/turnstile.js";
import { clean } from "../utils/clean.js";
import { CustomerSafeError } from "../utils/customer-safe-error.js";
import { assertGoogleConfigured, verifyGoogleIdToken } from "../services/google-auth.service.js";
import {
  createAdminSession,
  createStudentSession,
  revokeAdminSession,
  revokeStudentSession,
} from "../services/session.service.js";
import { requireAdmin, requireStudent } from "../middleware/auth.js";
import { ensureStudentAccount, getStudentProfile } from "../repositories/student-profiles.js";
import { logAuthEvent } from "../utils/auth-log.js";
import { trackLoginAndAlert } from "../services/login-security.service.js";

export const authRoutes = Router();

authRoutes.get("/admin/auth-config", (_req, res) => {
  const env = getEnv();
  res.json({
    ok: true,
    googleClientId: env.GOOGLE_CLIENT_ID,
    method: "google",
  });
});

authRoutes.get("/students/auth-config", (_req, res) => {
  res.json({
    ok: true,
    googleClientId: getEnv().GOOGLE_CLIENT_ID,
    method: "google",
  });
});

authRoutes.post("/admin/google", rateLimiters.adminGoogle, requireTurnstile, async (req, res, next) => {
  try {
    assertGoogleConfigured();
    const credential = String(req.body?.credential || "").trim();
    if (!credential) throw new CustomerSafeError("Sign-in failed. Please try again.", 400);

    const g = await verifyGoogleIdToken(credential);
    const env = getEnv();
    const audOk = g.aud === env.GOOGLE_CLIENT_ID;
    const emailLc = String(g.email || "").toLowerCase();
    if (!audOk || !g.email_verified || !env.ADMIN_EMAILS_LC.has(emailLc)) {
      await trackLoginAndAlert(req, {
        surface: "admin",
        event: "login_denied",
        email: emailLc || "unknown@denied",
        name: g.name || "",
      });
      throw new CustomerSafeError("Only the authorized Syncpedia Gmail can access admin.", 401);
    }

    const token = await createAdminSession(g.email);
    await logAuthEvent(req, {
      type: "admin_login",
      email: g.email,
      name: g.name || "",
    });
    res.json({ ok: true, token, email: g.email, name: g.name || "" });
  } catch (err) {
    next(err);
  }
});

authRoutes.post("/admin/logout", requireAdmin, async (req, res, next) => {
  try {
    const token = String((req as any).adminToken || "");
    const email = String((req as any).admin?.email || "");
    await revokeAdminSession(token);
    if (email) {
      await logAuthEvent(req, { type: "admin_logout", email });
    }
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

authRoutes.post("/students/google", rateLimiters.studentGoogle, requireTurnstile, async (req, res, next) => {
  try {
    assertGoogleConfigured();
    const credential = String(req.body?.credential || "").trim();
    if (!credential) throw new CustomerSafeError("Sign-in failed. Please try again.", 400);

    const g = await verifyGoogleIdToken(credential);
    const env = getEnv();
    const audOk = g.aud === env.GOOGLE_CLIENT_ID;
    if (!audOk || !g.email_verified || !g.email) {
      throw new CustomerSafeError("Gmail login failed. Use a verified Google account.", 401);
    }

    const token = await createStudentSession(g.email);
    const name = clean(g.name, 120) || g.email.split("@")[0];
    const picture = clean(g.picture, 500);

    let studentId = "";
    let profileComplete = false;
    try {
      const account = await ensureStudentAccount({ email: g.email, name, picture });
      studentId = account.studentId;
      profileComplete = Boolean(account.complete);
    } catch (err) {
      console.error("[syncpedia] ensureStudentAccount", err);
      try {
        const profile = await getStudentProfile(g.email);
        studentId = profile?.studentId || "";
        profileComplete = Boolean(profile?.complete);
      } catch {
        profileComplete = false;
      }
    }

    await logAuthEvent(req, {
      type: "student_login",
      email: g.email,
      name,
    });

    res.json({
      ok: true,
      token,
      email: g.email,
      name,
      picture,
      role: "student",
      studentId,
      profileComplete,
    });
  } catch (err) {
    next(err);
  }
});

authRoutes.post("/students/logout", requireStudent, async (req, res, next) => {
  try {
    const token = String((req as any).student?.token || "");
    const email = String((req as any).student?.email || "");
    if (token) await revokeStudentSession(token);
    if (email) {
      await logAuthEvent(req, { type: "student_logout", email });
    }
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

const gone = (_req: any, res: any) => {
  res.status(410).json({
    ok: false,
    error: "Use Continue with Gmail on the admin login page.",
  });
};

authRoutes.post("/admin/login", gone);
authRoutes.post("/admin/otp", gone);
authRoutes.post("/admin/otp/*path", gone);
