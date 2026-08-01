"use client";

import { useState } from "react";
import { appsApiBase } from "@/lib/api";
import { goPortal, studentsUrl } from "@/lib/site";

type Session = { email?: string; name?: string; phone?: string; token?: string };

type RazorpayCtor = new (opts: Record<string, unknown>) => {
  open: () => void;
  on: (event: string, cb: (resp: unknown) => void) => void;
};

declare global {
  interface Window {
    Razorpay?: RazorpayCtor;
  }
}

const SESSION_KEY = "syncpedia_session_v1";
const SAFE_PAY = "Payment could not be started. Please try again shortly.";
const SAFE_VERIFY =
  "Payment could not be verified. If money was deducted, contact Syncpedia support.";

function readSession(): Session | null {
  try {
    const local = JSON.parse(localStorage.getItem(SESSION_KEY) || "null") as Session | null;
    if (local?.email && local?.token) return local;
  } catch {
    /* ignore */
  }
  return null;
}

function loadRazorpay(): Promise<void> {
  if (window.Razorpay) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.onload = () => resolve();
    s.onerror = () => reject(new Error("razorpay"));
    document.head.appendChild(s);
  });
}

export function BuyCourseButton({
  slug,
  title,
  className = "button button-orange",
}: {
  slug: string;
  title: string;
  className?: string;
}) {
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");

  async function buy() {
    setStatus("");
    const user = readSession();
    if (!user?.email) {
      const next = encodeURIComponent(`/courses/${slug}`);
      goPortal(studentsUrl(`/login?next=${next}`));
      return;
    }

    setBusy(true);
    try {
      await loadRazorpay();
      const base = appsApiBase();
      const cfgRes = await fetch(`${base}/api/payments/config`);
      const cfg = (await cfgRes.json().catch(() => ({}))) as { keyId?: string };
      if (!cfgRes.ok || !cfg.keyId) {
        console.error("[Syncpedia] payments config");
        setStatus(SAFE_PAY);
        return;
      }

      const orderRes = await fetch(`${base}/api/payments/create-order`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug,
          title,
          email: user.email,
          name: user.name || "",
          phone: user.phone || "",
        }),
      });
      const order = (await orderRes.json().catch(() => ({}))) as {
        amount?: number;
        currency?: string;
        orderId?: string;
        error?: string;
      };
      if (!orderRes.ok || !order.orderId) {
        console.error("[Syncpedia] create-order", order);
        setStatus(SAFE_PAY);
        return;
      }

      if (!window.Razorpay) {
        setStatus(SAFE_PAY);
        return;
      }

      const rzp = new window.Razorpay({
        key: cfg.keyId,
        amount: order.amount,
        currency: order.currency || "INR",
        name: "Syncpedia",
        description: title || slug,
        order_id: order.orderId,
        prefill: {
          name: user.name || "",
          email: user.email,
          contact: user.phone || "",
        },
        theme: { color: "#ff662a" },
        handler: async (response: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          try {
            const verifyRes = await fetch(`${base}/api/payments/verify`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                slug,
                title,
                email: user.email,
                name: user.name || "",
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
              }),
            });
            if (!verifyRes.ok) {
              console.error("[Syncpedia] payment verify");
              setStatus(SAFE_VERIFY);
              return;
            }
            setStatus("Payment successful. Opening your student dashboard…");
            goPortal(studentsUrl("/dashboard?panel=courses-panel"));
          } catch {
            console.error("[Syncpedia] payment handler");
            setStatus(SAFE_VERIFY);
          }
        },
      });
      rzp.on("payment.failed", () => {
        console.error("[Syncpedia] payment failed");
        setStatus("Payment failed. Please try again.");
      });
      rzp.open();
    } catch {
      console.error("[Syncpedia] checkout");
      setStatus(SAFE_PAY);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button type="button" className={className} disabled={busy} onClick={() => void buy()}>
        {busy ? "Opening checkout…" : "Buy with Razorpay"}
      </button>
      {status ? (
        <p role="status" style={{ marginTop: 10, fontSize: 14 }}>
          {status}
        </p>
      ) : null}
    </>
  );
}
