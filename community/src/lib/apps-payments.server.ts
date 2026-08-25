/**
 * Server-side client for the existing Syncpedia Apps API Razorpay endpoints
 * (https://api.syncpedia.in/api/payments/*).
 */

function appsApiBase(): string {
  const fromEnv =
    (typeof import.meta !== "undefined" && import.meta.env?.VITE_API_URL) ||
    process.env.APPS_API_INTERNAL_URL ||
    process.env.VITE_API_URL ||
    process.env.API_URL ||
    "https://api.syncpedia.in";
  return String(fromEnv).replace(/\/$/, "");
}

function paymentsInternalHeaders(): Record<string, string> {
  const key = String(process.env.PAYMENTS_INTERNAL_KEY || "").trim();
  return key ? { "X-Payments-Internal-Key": key } : {};
}

const SAFE_START = "Payment could not be started. Please try again shortly.";
const SAFE_VERIFY =
  "Payment could not be verified. If money was deducted, contact Syncpedia support.";

async function appsJson<T>(path: string, init: RequestInit | undefined, safeError: string): Promise<T> {
  const res = await fetch(`${appsApiBase()}${path}`, {
    ...init,
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      ...paymentsInternalHeaders(),
      ...(init?.headers || {}),
    },
  });
  const data = (await res.json().catch(() => ({}))) as T & { error?: string; ok?: boolean };
  if (!res.ok) {
    console.error("[Syncpedia] apps payments", path, res.status, data);
    throw new Error(safeError);
  }
  return data;
}

export async function appsPaymentConfig(): Promise<{ keyId: string; enabled: boolean }> {
  const cfg = await appsJson<{ keyId?: string; enabled?: boolean }>(
    "/api/payments/config",
    undefined,
    SAFE_START,
  );
  const keyId = String(cfg.keyId || "").trim();
  if (!keyId) throw new Error(SAFE_START);
  return { keyId, enabled: cfg.enabled !== false };
}

export async function appsCreateOrder(input: {
  slug: string;
  title: string;
  email: string;
  name?: string;
  phone?: string;
  eventSourceUrl?: string;
}): Promise<{ orderId: string; amount: number; currency: string }> {
  const order = await appsJson<{ orderId?: string; amount?: number; currency?: string }>(
    "/api/payments/create-order",
    {
      method: "POST",
      body: JSON.stringify(input),
    },
    SAFE_START,
  );
  if (!order.orderId) throw new Error(SAFE_START);
  return {
    orderId: order.orderId,
    amount: Number(order.amount || 0),
    currency: String(order.currency || "INR"),
  };
}

export async function appsVerifyPayment(input: {
  slug: string;
  title: string;
  email: string;
  name?: string;
  phone?: string;
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
  eventSourceUrl?: string;
}): Promise<void> {
  const res = await appsJson<{ ok?: boolean }>(
    "/api/payments/verify",
    {
      method: "POST",
      body: JSON.stringify({
        razorpay_order_id: input.razorpay_order_id,
        razorpay_payment_id: input.razorpay_payment_id,
        razorpay_signature: input.razorpay_signature,
        eventSourceUrl: input.eventSourceUrl,
      }),
    },
    SAFE_VERIFY,
  );
  if (res.ok === false) throw new Error(SAFE_VERIFY);
}

export function checkoutEmail(uniqueId: string, gmail?: string): string {
  const real = String(gmail || "").trim().toLowerCase();
  if (real.includes("@")) return real.slice(0, 120);
  const id = String(uniqueId || "student")
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, "")
    .slice(0, 32);
  return `${id || "student"}@students.syncpedia.in`;
}
