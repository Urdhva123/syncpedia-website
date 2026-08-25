/* Syncpedia conversion + retargeting tracker (GA4 + Meta Pixel + optional Google Ads) */
(() => {
  const cfg = window.SYNCPEDIA_TRACKING || {};
  const gaReady = typeof window.gtag === "function";

  const newEventId = () => {
    try {
      if (typeof crypto !== "undefined" && crypto.randomUUID) return crypto.randomUUID();
    } catch {
      /* ignore */
    }
    return `sp_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  };

  const track = (eventName: string, params: Record<string, any> = {}) => {
    const eventId = String(params.eventId || params.eventID || newEventId());
    const payload = {
      ...params,
      eventId,
      page_path: location.pathname + location.search,
      page_title: document.title,
    };

    if (gaReady) {
      window.gtag("event", eventName, payload);
    }

    if (typeof window.fbq === "function") {
      const map: Record<string, string> = {
        generate_lead: "Lead",
        sign_up: "CompleteRegistration",
        purchase: "Purchase",
        view_item: "ViewContent",
        begin_checkout: "InitiateCheckout",
        add_payment_info: "AddPaymentInfo",
        contact: "Contact",
        search: "Search",
        start_trial: "StartTrial",
        submit_application: "SubmitApplication",
      };
      const metaName = map[eventName];
      const { eventId: _e, eventID: _i, ...rest } = payload;
      if (metaName) window.fbq("track", metaName, rest, { eventID: eventId });
      else window.fbq("trackCustom", eventName, rest, { eventID: eventId });
    }

    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ event: eventName, ...payload });
  };

  window.SyncpediaTrack = track;

  /* Meta Pixel bootstrap (only if ID is set) */
  const pixelId = String(cfg.metaPixelId || "").trim();
  if (pixelId && !window.fbq) {
    void (function (f: any, b: any, e: any, v: any, n?: any, t?: any, s?: any) {
      if (f.fbq) return;
      n = f.fbq = function () {
        n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments);
      };
      if (!f._fbq) f._fbq = n;
      n.push = n;
      n.loaded = true;
      n.version = "2.0";
      n.queue = [];
      t = b.createElement(e);
      t.async = true;
      t.src = v;
      s = b.getElementsByTagName(e)[0];
      s.parentNode.insertBefore(t, s);
    })(window, document, "script", "https://connect.facebook.net/en_US/fbevents.js");
    window.fbq!("init", pixelId);
    window.fbq!("track", "PageView");
  }

  /* Google Ads remarketing config if provided */
  if (gaReady && cfg.googleAdsId) {
    window.gtag("config", cfg.googleAdsId);
  }

  /* Auto-bind common CTAs */
  const bind = (selector: string, eventName: string, paramsFn?: Record<string, any> | ((el: Element) => Record<string, any>)) => {
    document.querySelectorAll(selector).forEach((el) => {
      el.addEventListener("click", () => {
        try {
          track(eventName, typeof paramsFn === "function" ? paramsFn(el) : paramsFn || {});
        } catch (_) {}
      });
    });
  };

  bind('a[href^="tel:"]', "click_call", { method: "phone" });
  bind('a[href*="wa.me"], a[href*="whatsapp.com"]', "click_whatsapp", { method: "whatsapp" });
  bind('a[href*="instagram.com"]', "click_social", { network: "instagram" });
  bind('a[href="contact.html"], a[href*="contact.html?"]', "click_contact_nav", { destination: "contact" });
  bind('a[href="signup.html"], a[href*="signup.html"]', "click_signup_nav", { destination: "signup" });
  bind('a[href="login.html"], a[href*="login.html"]', "click_login_nav", { destination: "login" });
  bind(".course-card, a[href*='course-details.html']", "view_item", (el) => ({
    item_name: el.getAttribute("aria-label") || el.textContent?.trim()?.slice(0, 80) || "course"
  }));

  /* Lead form */
  document.getElementById("lead-form")?.addEventListener("submit", () => {
    const intent = document.querySelector<HTMLInputElement>('#lead-form input[name="intent"]:checked')?.value || "student";
    track("generate_lead", { lead_type: intent, form_id: "lead-form" });
  });

  /* Auth forms */
  document.querySelectorAll(".auth-form").forEach((form) => {
    form.addEventListener("submit", () => {
      const isSignup = document.body.classList.contains("auth-page--signup") || /signup/i.test(location.pathname);
      track(isSignup ? "sign_up" : "login", { method: "email" });
    });
  });

  document.querySelectorAll(".auth-google").forEach((btn) => {
    btn.addEventListener("click", () => {
      const isSignup = document.body.classList.contains("auth-page--signup");
      track(isSignup ? "sign_up" : "login", { method: "google" });
    });
  });

  /* Troy open / send hooks */
  document.addEventListener("troy:open", () => track("troy_open", { engagement_type: "chatbot" }));
  document.addEventListener("troy:send", (event) => {
    track("troy_message", { engagement_type: "chatbot", message_len: (event as CustomEvent).detail?.length || 0 });
  });
  document.addEventListener("troy:lead", () => track("generate_lead", { lead_type: "troy", method: "chatbot" }));
})();
