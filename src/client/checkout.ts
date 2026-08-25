/* Syncpedia Razorpay checkout helper */
(() => {
  const API = () =>
    window.SYNCPEDIA_TRACKING?.appsApi ||
    window.SYNCPEDIA_APPS_API ||
    (/^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? "http://localhost:8790" : "https://api.syncpedia.in");

  const loadScript = () =>
    new Promise((resolve, reject) => {
      if (window.Razorpay) return resolve(undefined);
      const s = document.createElement("script");
      s.src = "https://checkout.razorpay.com/v1/checkout.js";
      s.onload = () => resolve(undefined);
      s.onerror = () => reject(new Error("Could not load Razorpay"));
      document.head.appendChild(s);
    });

  const session = () => window.SyncpediaAuth?.read?.() || null;

  async function buyCourse({ slug, title, button }: { slug: string; title?: string | null; button?: HTMLButtonElement | null }) {
    const user = session();
    if (!user?.email) {
      const next = encodeURIComponent(location.pathname.split("/").pop() + location.search);
      location.href = location.hostname.includes("students.")
        ? `login.html?next=${next}`
        : `https://students.syncpedia.in/login.html?next=${next}`;
      return;
    }

    const original = button ? button.textContent : "";
    if (button) {
      button.disabled = true;
      button.textContent = "Opening checkout…";
    }

    try {
      await loadScript();
      const cfgRes = await fetch(`${API()}/api/payments/config`);
      const cfg = await cfgRes.json();
      if (!cfgRes.ok || !cfg.keyId) {
        window.SyncSafe?.logTech?.("payments config", cfg);
        throw new Error(window.SyncSafe?.SAFE?.payment || "Payment could not be started. Please try again shortly.");
      }

      const orderRes = await fetch(`${API()}/api/payments/create-order`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(user.token ? { Authorization: `Bearer ${user.token}`, "X-Student-Email": user.email } : {}),
        },
        body: JSON.stringify({
          slug,
          title,
          email: user.email,
          name: user.name || "",
          phone: user.phone || ""
        })
      });
      const order = await orderRes.json();
      if (!orderRes.ok) {
        window.SyncSafe?.logTech?.("create-order", order);
        throw new Error(window.SyncSafe?.friendly?.(order.error, window.SyncSafe?.SAFE?.payment) || "Payment could not be started. Please try again shortly.");
      }

      const rzp = new window.Razorpay!({
        key: cfg.keyId,
        amount: order.amount,
        currency: order.currency || "INR",
        name: "Syncpedia",
        description: title || slug,
        order_id: order.orderId,
        prefill: {
          name: user.name || "",
          email: user.email,
          contact: user.phone || ""
        },
        theme: { color: "#ff662a" },
        handler: async (response) => {
          try {
            const verifyRes = await fetch(`${API()}/api/payments/verify`, {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                ...(user.token ? { Authorization: `Bearer ${user.token}`, "X-Student-Email": user.email } : {}),
              },
              body: JSON.stringify({
                email: user.email,
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature
              })
            });
            const verified = await verifyRes.json();
            if (!verifyRes.ok) {
              window.SyncSafe?.logTech?.("payment verify", verified);
              throw new Error(window.SyncSafe?.SAFE?.paymentVerify || "Payment could not be verified. If money was deducted, contact Syncpedia support.");
            }
            alert("Payment successful. Course unlocked in your student dashboard.");
            location.href = location.hostname.includes("students.")
              ? "dashboard.html#courses-panel"
              : "https://students.syncpedia.in/dashboard.html#courses-panel";
          } catch (err) {
            window.SyncSafe?.logTech?.("payment handler", err);
            alert(window.SyncSafe?.friendly?.(err, window.SyncSafe?.SAFE?.paymentVerify) || "Payment could not be verified. If money was deducted, contact Syncpedia support.");
          }
        }
      });
      rzp.on("payment.failed", (resp) => {
        window.SyncSafe?.logTech?.("payment failed", resp);
        alert("Payment failed. Please try again.");
      });
      rzp.open();
    } catch (err) {
      window.SyncSafe?.logTech?.("checkout", err);
      alert(window.SyncSafe?.friendly?.(err, window.SyncSafe?.SAFE?.payment) || "Payment could not be started. Please try again shortly.");
    } finally {
      if (button) {
        button.disabled = false;
        button.textContent = original || "Buy now";
      }
    }
  }

  document.addEventListener("click", (event) => {
    const btn = (event.target as Element | null)?.closest("[data-buy-course]") as HTMLButtonElement | null;
    if (!btn) return;
    event.preventDefault();
    buyCourse({
      slug: btn.getAttribute("data-buy-course") || "",
      title: btn.getAttribute("data-buy-title") || btn.getAttribute("data-buy-course") || "",
      button: btn
    });
  });

  window.SyncpediaPay = { buyCourse };
})();
