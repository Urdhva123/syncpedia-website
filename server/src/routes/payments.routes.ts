import { Router } from "express";
import { rateLimiters } from "../middleware/rate-limit.js";
import { requirePaymentCreateAuth } from "../middleware/payment-auth.js";
import { requireStudent } from "../middleware/auth.js";
import { clean } from "../utils/clean.js";
import { CustomerSafeError, SAFE } from "../utils/customer-safe-error.js";
import { getEnv } from "../config/env.js";
import { cacheGetOrSet } from "../cache/cache.js";
import { keys } from "../cache/keys.js";
import {
  createOrder,
  finalizeVerifiedPayment,
  myCourses,
  paymentConfig,
} from "../services/razorpay.service.js";

export const paymentsRoutes = Router();

paymentsRoutes.get("/payments/config", async (_req, res, next) => {
  try {
    const cfg = await cacheGetOrSet(keys.paymentsConfig(), async () => paymentConfig(), 120);
    res.json(cfg);
  } catch (err) {
    next(err);
  }
});

paymentsRoutes.post(
  "/payments/create-order",
  rateLimiters.createOrder,
  requirePaymentCreateAuth,
  async (req, res, next) => {
    try {
      const data = req.body || {};
      const studentEmail = String((req as { student?: { email?: string } }).student?.email || "").toLowerCase();
      const email = studentEmail || clean(data.email, 120).toLowerCase();
      res.json(
        await createOrder({
          ...data,
          email,
          name: studentEmail ? data.name : data.name,
          clientUserAgent: String(req.headers["user-agent"] || ""),
          clientIp: String((req as { ip?: string }).ip || req.socket.remoteAddress || ""),
        }),
      );
    } catch (err) {
      next(err);
    }
  },
);

paymentsRoutes.post(
  "/payments/verify",
  rateLimiters.verifyPayment,
  async (req, res, next) => {
    try {
      if (!getEnv().RAZORPAY_KEY_SECRET) {
        console.error("verify blocked: Razorpay secret missing");
        throw new CustomerSafeError(SAFE.paymentVerify, 503);
      }
      const data = req.body || {};
      const orderId = clean(data.razorpay_order_id, 80);
      const paymentId = clean(data.razorpay_payment_id, 80);
      const signature = clean(data.razorpay_signature, 200);
      if (!orderId || !paymentId || !signature) {
        throw new CustomerSafeError("Missing payment fields", 400);
      }

      // Optional student bind — if Bearer present, email must match order notes.
      let expectedEmail: string | undefined;
      const header = String(req.headers.authorization || "");
      const token = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
      const claimed = clean(data.email || req.headers["x-student-email"], 120).toLowerCase();
      if (token && claimed) {
        const { resolveStudentAuth } = await import("../session/session.service.js");
        const auth = await resolveStudentAuth(token, claimed);
        if (auth) expectedEmail = auth.email;
      }

      const purchase = await finalizeVerifiedPayment({
        orderId,
        paymentId,
        signature,
        expectedEmail,
        fbp: data.fbp,
        fbc: data.fbc,
        eventSourceUrl: data.eventSourceUrl,
        clientUserAgent: String(req.headers["user-agent"] || ""),
        clientIp: String((req as { ip?: string }).ip || req.socket.remoteAddress || ""),
      });
      res.json({ ok: true, purchase });
    } catch (err) {
      next(err);
    }
  },
);

paymentsRoutes.get(
  "/payments/my-courses",
  rateLimiters.myCourses,
  requireStudent,
  async (req, res, next) => {
    try {
      const email = String((req as { student?: { email?: string } }).student?.email || "").toLowerCase();
      res.json(await myCourses(email));
    } catch (err) {
      next(err);
    }
  },
);
