type RazorpayCtor = new (opts: Record<string, unknown>) => {
  open: () => void;
  on: (event: string, cb: (resp: unknown) => void) => void;
};

declare global {
  interface Window {
    Razorpay?: RazorpayCtor;
  }
}

export type RazorpaySuccess = {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
};

export function loadRazorpay(): Promise<void> {
  if (typeof window === "undefined") return Promise.reject(new Error("razorpay"));
  if (window.Razorpay) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error("razorpay"));
    document.head.appendChild(s);
  });
}

export async function openRazorpayCheckout(opts: {
  keyId: string;
  orderId: string;
  amount: number;
  currency?: string;
  title: string;
  email: string;
  name?: string;
  phone?: string;
  onSuccess: (res: RazorpaySuccess) => Promise<void>;
  onFailed?: () => void;
}): Promise<void> {
  await loadRazorpay();
  if (!window.Razorpay) throw new Error("Payment could not be started. Please try again shortly.");
  const rzp = new window.Razorpay({
    key: opts.keyId,
    amount: opts.amount,
    currency: opts.currency || "INR",
    name: "Syncpedia",
    description: opts.title,
    order_id: opts.orderId,
    prefill: {
      name: opts.name || "",
      email: opts.email,
      contact: opts.phone || "",
    },
    theme: { color: "#ff662a" },
    handler: (response: RazorpaySuccess) => {
      void opts.onSuccess(response);
    },
  });
  rzp.on("payment.failed", () => {
    opts.onFailed?.();
  });
  rzp.open();
}
