import { Router } from "express";
import { getEnv } from "../config/env.js";
import { requireStudent } from "../middleware/auth.js";
import { rateLimiters } from "../middleware/rate-limit.js";
import { clean } from "../utils/clean.js";
import { CustomerSafeError, SAFE } from "../utils/customer-safe-error.js";
import { cacheGetOrSet } from "../cache/cache.js";
import { keys } from "../cache/keys.js";
import {
  createOrder,
  myCourses,
  paymentConfig,
  recordPurchase,
  verifyPaymentSignature,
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

paymentsRoutes.post("/payments/create-order", rateLimiters.createOrder, async (req, res, next) => {
  try {
    res.json(await createOrder(req.body || {}));
  } catch (err) {
    next(err);
  }
});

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
      const email = clean(data.email, 120).toLowerCase();
      const slug = clean(data.slug, 120);
      if (!orderId || !paymentId || !signature || !email || !slug) {
        throw new CustomerSafeError("Missing payment fields", 400);
      }
      if (!verifyPaymentSignature(orderId, paymentId, signature)) {
        throw new CustomerSafeError("Invalid payment signature", 401);
      }
      const purchase = await recordPurchase({
        email,
        name: data.name,
        slug,
        title: data.title,
        orderId,
        paymentId,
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
      const email = String((req as any).student?.email || "").toLowerCase();
      res.json(await myCourses(email));
    } catch (err) {
      next(err);
    }
  },
);
