import crypto from "node:crypto";
import { getEnv } from "../config/env.js";
import { amountPaise } from "../domain/course-prices.js";
import { CustomerSafeError, SAFE } from "../utils/customer-safe-error.js";
import { clean } from "../utils/clean.js";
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

export async function createOrder(input: {
  slug: string;
  title?: string;
  email: string;
  name?: string;
  phone?: string;
}) {
  const { RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET } = getEnv();
  if (!RAZORPAY_KEY_ID || !RAZORPAY_KEY_SECRET) {
    console.error("create-order blocked: Razorpay keys missing");
    throw new CustomerSafeError(SAFE.payment, 503);
  }
  const slug = clean(input.slug, 120);
  const title = clean(input.title, 200) || slug;
  const email = clean(input.email, 120).toLowerCase();
  if (!slug || !email) throw new CustomerSafeError("Course and email required", 400);

  const amount = amountPaise(slug);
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
        name: clean(input.name, 120),
        phone: clean(input.phone, 40),
      },
    }),
  });
  const rz = (await rzRes.json()) as any;
  if (!rzRes.ok) {
    console.error("Razorpay order failed:", rz.error || rz);
    throw new CustomerSafeError(SAFE.payment, 502);
  }
  return {
    ok: true as const,
    orderId: rz.id as string,
    amount: rz.amount as number,
    currency: rz.currency as string,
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

export async function recordPurchase(input: {
  email: string;
  name?: string;
  slug: string;
  title?: string;
  orderId: string;
  paymentId: string;
}) {
  const email = clean(input.email, 120).toLowerCase();
  const slug = clean(input.slug, 120);
  const record = {
    id: newId(),
    email,
    name: clean(input.name, 120),
    slug,
    title: clean(input.title, 200) || slug,
    orderId: input.orderId,
    paymentId: input.paymentId,
    amount: amountPaise(slug),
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

  // Congratulations WhatsApp for registered students (phone from StudentProfile)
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

/** Idempotent webhook enrollment by paymentId. */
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
  const purchase = await recordPurchase(payload);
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
  const email = clean(emailRaw, 120).toLowerCase();
  if (!email) throw new CustomerSafeError("email required", 400);
  const mine = await listPurchasesByEmail(email);
  return { ok: true as const, purchases: mine };
}
