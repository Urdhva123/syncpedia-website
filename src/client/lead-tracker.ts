/* Sends leads + pageviews to Syncpedia Apps API (best-effort). */
(() => {
  const API = window.SYNCPEDIA_TRACKING?.appsApi || window.SYNCPEDIA_APPS_API || "http://localhost:8790";

  const utm = () => {
    const p = new URLSearchParams(location.search);
    return {
      utm_source: p.get("utm_source") || "",
      utm_medium: p.get("utm_medium") || "",
      utm_campaign: p.get("utm_campaign") || ""
    };
  };

  const PROTECTED = new Set(["contact", "job_apply"]);

  const sendLead = async (payload: Record<string, any>) => {
    const body: Record<string, any> = {
      source: location.pathname.split("/").pop() || "index.html",
      referrer: document.referrer || "",
      userAgent: navigator.userAgent,
      utm: utm(),
      ...payload
    };
    if (PROTECTED.has(String(body.type || ""))) {
      try {
        const token = await window.SyncpediaTurnstile?.getToken?.(String(body.type));
        if (token) body.turnstileToken = token;
      } catch (err) {
        window.SyncSafe?.logTech?.("lead turnstile", err);
        return;
      }
    }
    try {
      fetch(`${API}/api/leads`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        keepalive: true
      }).catch(() => {});
    } catch (_) {}
  };

  window.SyncpediaLead = { send: sendLead };

  // Pageview for marketing
  void sendLead({
    type: "pageview",
    page: location.pathname + location.search
  });

  // Hook existing track events when available
  const prev = window.SyncpediaTrack;
  if (typeof prev === "function") {
    window.SyncpediaTrack = (eventName: string, params: Record<string, any> = {}) => {
      prev(eventName, params);
      const map: Record<string, string> = {
        sign_up: "signup",
        login: "login",
        generate_lead: params.lead_type === "job_apply" ? "job_apply" : "contact",
        click_whatsapp: "whatsapp",
        click_call: "call",
        troy_open: "troy"
      };
      if (map[eventName]) {
        void sendLead({
          type: map[eventName],
          name: params.name || "",
          email: params.email || "",
          phone: params.phone || "",
          intent: params.lead_type || "",
          course: params.course || "",
          jobId: params.job_id || "",
          details: params
        });
      }
    };
  }
})();
