import crypto from "node:crypto";
import { getEnv } from "../config/env.js";
import { amountPaise, isKnownCourseSlug } from "../domain/course-prices.js";
import { CustomerSafeError, SAFE } from "../utils/customer-safe-error.js";
import { clean, cleanEmail, cleanPlain, cleanSlug } from "../utils/clean.js";
import {
  createLead,
  createPurchase,
  findPurchaseByPaymentId,
  listPurchasesByEmail,
  newId,
} from "../repositories/prisma-store.js";

function authHeader(): string {
  const { RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET } = getEnv();
  return `Basic ${Buffer.from(`${RAZORPAY_KEY_ID}:${RAZORPAY_KEY_SECRET}`).toString("base64")}`;
}

export function paymentConfig() {
  const { RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET } = getEnv();
  return {
    ok: true as const,
    enabled: Boolean(RAZORPAY_KEY_ID && RAZORPAY_KEY_SECRET),
    keyId: RAZORPAY_KEY_ID || "",
    currency: "INR" as const,
  };
}

async function razorpayGet<T>(path: string): Promise<T> {
  const res = await fetch(`https://api.razorpay.com/v1${path}`, {
    headers: { Authorization: authHeader() },
  });
  const data = (await res.json()) as T & { error?: unknown };
  if (!res.ok) {
    console.error("Razorpay GET failed:", path, (data as { error?: unknown }).error || data);
    throw new CustomerSafeError(SAFE.paymentVerify, 502);
  }
  return data;
}

export async function createOrder(input: {
  slug: string;
  title?: string;
  email: string;
  name?: string;
  phone?: string;
  fbp?: string;
  fbc?: string;
  eventSourceUrl?: string;
  clientUserAgent?: string;
  clientIp?: string;
}) {
  const { RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET } = getEnv();
  if (!RAZORPAY_KEY_ID || !RAZORPAY_KEY_SECRET) {
    console.error("create-order blocked: Razorpay keys missing");
    throw new CustomerSafeError(SAFE.payment, 503);
  }
  const slug = cleanSlug(input.slug);
  const email = cleanEmail(input.email);
  const title = cleanPlain(input.title, 200) || slug;
  const name = cleanPlain(input.name, 120);
  const phone = clean(input.phone, 40).replace(/[^\d+]/g, "").slice(0, 20);

  if (!slug || !email) throw new CustomerSafeError("Course and email required", 400);
  if (!isKnownCourseSlug(slug)) {
    throw new CustomerSafeError("Unknown course. Choose a listed Syncpedia course.", 400);
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new CustomerSafeError("Valid email required", 400);
  }

  const amount = amountPaise(slug);
  if (amount == null || amount < 100) {
    throw new CustomerSafeError("Unknown course. Choose a listed Syncpedia course.", 400);
  }

  const receipt = `sp_${slug.slice(0, 20)}_${Date.now()}`.slice(0, 40);
  const rzRes = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: {
      Authorization: authHeader(),
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      amount,
      currency: "INR",
      receipt,
      notes: {
        slug,
        title,
        email,
        name,
        phone,
      },
    }),
  });
  const rz = (await rzRes.json()) as {
    id?: string;
    amount?: number;
    currency?: string;
    error?: unknown;
  };
  if (!rzRes.ok || !rz.id) {
    console.error("Razorpay order failed:", rz.error || rz);
    throw new CustomerSafeError(SAFE.payment, 502);
  }

  try {
    const { trackMetaCapi } = await import("./meta-capi.js");
    trackMetaCapi({
      eventName: "initiate_checkout",
      eventId: String(rz.id || ""),
      eventSourceUrl: clean(input.eventSourceUrl || "https://www.syncpedia.in/students", 1000),
      clientUserAgent: clean(input.clientUserAgent, 300),
      clientIp: clean(input.clientIp, 64),
      email,
      phone,
      fbp: clean(input.fbp, 200),
      fbc: clean(input.fbc, 200),
      value: amount / 100,
      currency: "INR",
      customData: { content_ids: [slug], content_type: "product", content_name: title },
    });
  } catch (err) {
    console.error("[Syncpedia] create-order meta-capi", err);
  }

  return {
    ok: true as const,
    orderId: rz.id,
    amount: Number(rz.amount || amount),
    currency: String(rz.currency || "INR"),
    slug,
    title,
  };
}

export function verifyPaymentSignature(orderId: string, paymentId: string, signature: string): boolean {
  const secret = getEnv().RAZORPAY_KEY_SECRET;
  if (!secret) return false;
  const expected = crypto.createHmac("sha256", secret).update(`${orderId}|${paymentId}`).digest("hex");
  const a = Buffer.from(expected);
  const b = Buffer.from(signature);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

/**
 * Grant course from Razorpay-stored order notes only — never trust client slug/email.
 * Idempotent on paymentId.
 */
export async function finalizeVerifiedPayment(input: {
  orderId: string;
  paymentId: string;
  signature: string;
  fbp?: string;
  fbc?: string;
  eventSourceUrl?: string;
  clientUserAgent?: string;
  clientIp?: string;
  /** Optional: must match stored order email when a student session is bound. */
  expectedEmail?: string;
}) {
  if (!verifyPaymentSignature(input.orderId, input.paymentId, input.signature)) {
    throw new CustomerSafeError("Invalid payment signature", 401);
  }

  const existing = await findPurchaseByPaymentId(input.paymentId);
  if (existing) return existing;

  type RzOrder = {
    id?: string;
    amount?: number;
    currency?: string;
    status?: string;
    notes?: Record<string, string>;
  };
  type RzPayment = {
    id?: string;
    order_id?: string;
    amount?: number;
    status?: string;
    email?: string;
  };

  const [order, payment] = await Promise.all([
    razorpayGet<RzOrder>(`/orders/${encodeURIComponent(input.orderId)}`),
    razorpayGet<RzPayment>(`/payments/${encodeURIComponent(input.paymentId)}`),
  ]);

  if (String(payment.order_id || "") !== input.orderId) {
    throw new CustomerSafeError("Payment does not match order", 400);
  }
  const paidStatuses = new Set(["captured", "authorized"]);
  if (payment.status && !paidStatuses.has(String(payment.status))) {
    throw new CustomerSafeError("Payment not completed", 400);
  }

  const notes = order.notes || {};
  const slug = cleanSlug(notes.slug);
  const email = cleanEmail(notes.email || payment.email);
  const title = cleanPlain(notes.title, 200) || slug;
  const name = cleanPlain(notes.name, 120);

  if (!slug || !email) {
    throw new CustomerSafeError("Order is missing course or email", 400);
  }
  if (!isKnownCourseSlug(slug)) {
    throw new CustomerSafeError("Unknown course on order", 400);
  }
  if (input.expectedEmail && cleanEmail(input.expectedEmail) !== email) {
    throw new CustomerSafeError("Payment email does not match signed-in account", 403);
  }

  const expectedAmount = amountPaise(slug);
  if (expectedAmount == null) {
    throw new CustomerSafeError("Unknown course on order", 400);
  }
  const orderAmount = Number(order.amount || 0);
  const payAmount = Number(payment.amount || 0);
  if (orderAmount !== expectedAmount || (payAmount && payAmount !== expectedAmount)) {
    console.error("Payment amount mismatch", {
      slug,
      expectedAmount,
      orderAmount,
      payAmount,
      orderId: input.orderId,
      paymentId: input.paymentId,
    });
    throw new CustomerSafeError("Payment amount mismatch", 400);
  }

  return recordPurchase({
    email,
    name,
    slug,
    title,
    orderId: input.orderId,
    paymentId: input.paymentId,
    amount: expectedAmount,
    fbp: input.fbp,
    fbc: input.fbc,
    eventSourceUrl: input.eventSourceUrl,
    clientUserAgent: input.clientUserAgent,
    clientIp: input.clientIp,
    phone: clean(notes.phone, 40),
  });
}

export async function recordPurchase(input: {
  email: string;
  name?: string;
  slug: string;
  title?: string;
  orderId: string;
  paymentId: string;
  amount?: number;
  fbp?: string;
  fbc?: string;
  eventSourceUrl?: string;
  clientUserAgent?: string;
  clientIp?: string;
  phone?: string;
}) {
  const email = cleanEmail(input.email);
  const slug = cleanSlug(input.slug);
  if (!email || !slug) throw new CustomerSafeError("Invalid purchase", 400);

  const existing = await findPurchaseByPaymentId(input.paymentId);
  if (existing) return existing;

  const amount = typeof input.amount === "number" ? input.amount : amountPaise(slug);
  if (amount == null) throw new CustomerSafeError("Unknown course", 400);

  const record = {
    id: newId(),
    email,
    name: cleanPlain(input.name, 120),
    slug,
    title: cleanPlain(input.title, 200) || slug,
    orderId: input.orderId,
    paymentId: input.paymentId,
    amount,
    currency: "INR",
    status: "paid",
    createdAt: new Date().toISOString(),
  };
  const saved = await createPurchase(record);
  try {
    await createLead({
      id: newId(),
      type: "purchase",
      name: record.name,
      email,
      phone: "",
      course: slug,
      source: "razorpay",
      status: "paid",
      paymentId: input.paymentId,
      createdAt: record.createdAt,
    });
  } catch {
    /* best-effort */
  }

  try {
    const { trackMetaCapi } = await import("./meta-capi.js");
    trackMetaCapi({
      eventName: "purchase",
      eventId: input.paymentId || record.id,
      eventSourceUrl: clean(input.eventSourceUrl || "https://www.syncpedia.in/students", 1000),
      clientUserAgent: clean(input.clientUserAgent, 300),
      clientIp: clean(input.clientIp, 64),
      email,
      phone: clean(input.phone, 40),
      fbp: clean(input.fbp, 200),
      fbc: clean(input.fbc, 200),
      value: (record.amount || 0) / 100,
      currency: "INR",
      customData: {
        content_ids: [slug],
        content_type: "product",
        content_name: record.title,
      },
    });
  } catch (err) {
    console.error("[Syncpedia] purchase meta-capi", err);
  }

  void (async () => {
    try {
      const { getStudentProfile } = await import("../repositories/student-profiles.js");
      const { notifyEnrollCongratsWhatsApp, notifyAdminWhatsAppAlert } = await import(
        "./whatsapp-notify.js"
      );
      const profile = await getStudentProfile(email);
      const mobile = String(profile?.phone || "").trim();
      if (mobile) {
        await notifyEnrollCongratsWhatsApp({
          mobile,
          name: record.name || profile?.name || "Student",
          course: record.title || slug,
        });
      }
      await notifyAdminWhatsAppAlert({
        name: record.name || email,
        phone: mobile || email,
        course: record.title || slug,
        kind: "enroll",
      });
    } catch (err) {
      console.error("[Syncpedia] purchase WhatsApp notify", err);
    }
  })();

  return saved;
}

/** Idempotent webhook enrollment by paymentId — notes from Razorpay only. */
export async function upsertPurchaseFromWebhook(payload: {
  email: string;
  name?: string;
  slug: string;
  title?: string;
  orderId: string;
  paymentId: string;
  amount?: number;
}) {
  const existing = await findPurchaseByPaymentId(payload.paymentId);
  if (existing) return { purchase: existing, created: false };
  const slug = cleanSlug(payload.slug);
  const email = cleanEmail(payload.email);
  if (!slug || !email || !isKnownCourseSlug(slug)) {
    return { purchase: null, created: false, skipped: true as const };
  }
  const expected = amountPaise(slug);
  if (expected == null) return { purchase: null, created: false, skipped: true as const };
  if (typeof payload.amount === "number" && payload.amount > 0 && payload.amount !== expected) {
    console.error("Webhook amount mismatch", { slug, expected, got: payload.amount });
    throw new CustomerSafeError("Payment amount mismatch", 400);
  }
  const purchase = await recordPurchase({
    ...payload,
    email,
    slug,
    title: cleanPlain(payload.title, 200),
    name: cleanPlain(payload.name, 120),
    amount: expected,
  });
  return { purchase, created: true };
}

export function verifyWebhookSignature(rawBody: Buffer | string, signature: string): boolean {
  const secret = getEnv().RAZORPAY_WEBHOOK_SECRET;
  if (!secret || !signature) return false;
  const expected = crypto.createHmac("sha256", secret).update(rawBody).digest("hex");
  const a = Buffer.from(expected);
  const b = Buffer.from(signature);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export async function myCourses(emailRaw: string) {
  const email = cleanEmail(emailRaw);
  if (!email) throw new CustomerSafeError("email required", 400);
  const mine = await listPurchasesByEmail(email);
  return { ok: true as const, purchases: mine };
}
