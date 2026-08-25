import { Router } from "express";
import { CustomerSafeError } from "../utils/customer-safe-error.js";
import {
  upsertPurchaseFromWebhook,
  verifyWebhookSignature,
} from "../services/razorpay.service.js";

export const paymentsWebhookRoutes = Router();

/**
 * Razorpay webhook — verifies X-Razorpay-Signature against RAZORPAY_WEBHOOK_SECRET.
 * Idempotent on paymentId. Mount with express.raw for this path.
 */
paymentsWebhookRoutes.post("/payments/webhook", async (req, res, next) => {
  try {
    const signature = String(req.headers["x-razorpay-signature"] || "");
    const raw = (req as any).rawBody as Buffer | undefined;
    const bodyBuf = raw || Buffer.from(typeof req.body === "string" ? req.body : JSON.stringify(req.body || {}));

    if (!verifyWebhookSignature(bodyBuf, signature)) {
      throw new CustomerSafeError("Invalid webhook signature", 401);
    }

    const event = typeof req.body === "object" && req.body && !Buffer.isBuffer(req.body)
      ? req.body
      : JSON.parse(bodyBuf.toString("utf8"));

    const entity = event?.payload?.payment?.entity || event?.payload?.order?.entity || {};
    const paymentId = String(entity.id || entity.payment_id || "");
    const orderId = String(entity.order_id || "");
    const notes = entity.notes || {};
    const email = String(notes.email || entity.email || "");
    const slug = String(notes.slug || "");

    if (!paymentId || !email || !slug) {
      return res.json({ ok: true, skipped: true });
    }

    const { purchase, created, skipped } = await upsertPurchaseFromWebhook({
      email,
      name: notes.name,
      slug,
      title: notes.title,
      orderId,
      paymentId,
      amount: entity.amount,
    });

    if (skipped || !purchase) {
      return res.json({ ok: true, skipped: true });
    }

    res.json({ ok: true, created, purchaseId: purchase.id });
  } catch (err) {
    next(err);
  }
});
