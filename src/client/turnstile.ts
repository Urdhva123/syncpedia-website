/**
 * Invisible / interaction-only Cloudflare Turnstile helper.
 * Does not alter page layout when keys are missing or widget stays invisible.
 */
(() => {
  const API = () =>
    window.SYNCPEDIA_TRACKING?.appsApi ||
    window.SYNCPEDIA_APPS_API ||
    (/^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? "http://localhost:8790" : "https://api.syncpedia.in");

  const SCRIPT_SRC = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
  const HOST_ID = "syncpedia-turnstile-host";

  type Config = { enabled: boolean; siteKey: string };

  let config: Config | null = null;
  let configPromise: Promise<Config> | null = null;
  let scriptPromise: Promise<void> | null = null;
  let widgetId: string | null = null;
  let pendingResolve: ((token: string) => void) | null = null;
  let pendingReject: ((err: Error) => void) | null = null;

  const emptyConfig = (): Config => ({ enabled: false, siteKey: "" });

  async function loadConfig(): Promise<Config> {
    if (config) return config;
    if (configPromise) return configPromise;
    configPromise = fetch(`${API()}/api/turnstile/config`)
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.enabled || !data.siteKey) return emptyConfig();
        return { enabled: true, siteKey: String(data.siteKey) };
      })
      .catch(() => emptyConfig())
      .then((c) => {
        config = c;
        return c;
      });
    return configPromise;
  }

  function loadScript(): Promise<void> {
    if ((window as any).turnstile) return Promise.resolve();
    if (scriptPromise) return scriptPromise;
    scriptPromise = new Promise((resolve, reject) => {
      const existing = document.querySelector(`script[src^="https://challenges.cloudflare.com/turnstile"]`);
      if (existing) {
        existing.addEventListener("load", () => resolve());
        existing.addEventListener("error", () => reject(new Error("turnstile script")));
        if ((window as any).turnstile) resolve();
        return;
      }
      const s = document.createElement("script");
      s.src = SCRIPT_SRC;
      s.async = true;
      s.onload = () => resolve();
      s.onerror = () => reject(new Error("turnstile script"));
      document.head.appendChild(s);
    });
    return scriptPromise;
  }

  function ensureHost(): HTMLElement {
    let el = document.getElementById(HOST_ID);
    if (el) return el;
    el = document.createElement("div");
    el.id = HOST_ID;
    el.setAttribute("aria-hidden", "true");
    el.style.cssText =
      "position:absolute;width:0;height:0;overflow:hidden;clip:rect(0,0,0,0);pointer-events:none;opacity:0";
    document.body.appendChild(el);
    return el;
  }

  function renderWidget(siteKey: string): Promise<void> {
    const turnstile = (window as any).turnstile;
    if (!turnstile) return Promise.reject(new Error("turnstile missing"));
    if (widgetId != null) return Promise.resolve();
    const host = ensureHost();
    widgetId = turnstile.render(host, {
      sitekey: siteKey,
      size: "invisible",
      appearance: "interaction-only",
      execution: "execute",
      callback: (token: string) => {
        pendingResolve?.(token);
        pendingResolve = null;
        pendingReject = null;
      },
      "error-callback": () => {
        pendingReject?.(new Error("turnstile failed"));
        pendingResolve = null;
        pendingReject = null;
      },
      "expired-callback": () => {
        try {
          turnstile.reset(widgetId);
        } catch (_) { /* ignore */ }
      },
    });
    return Promise.resolve();
  }

  async function ready(): Promise<boolean> {
    const c = await loadConfig();
    if (!c.enabled) return false;
    try {
      await loadScript();
      await renderWidget(c.siteKey);
      return true;
    } catch (err) {
      window.SyncSafe?.logTech?.("turnstile ready", err);
      return false;
    }
  }

  /**
   * Returns a fresh Turnstile token, or null when Turnstile is disabled.
   * Throws (customer-safe callers should catch) when enabled but token fails.
   */
  async function getToken(action = "submit"): Promise<string | null> {
    const c = await loadConfig();
    if (!c.enabled) return null;
    await loadScript();
    await renderWidget(c.siteKey);
    const turnstile = (window as any).turnstile;
    if (!turnstile || widgetId == null) {
      throw new Error("Verification unavailable");
    }
    return new Promise<string>((resolve, reject) => {
      pendingResolve = resolve;
      pendingReject = reject;
      try {
        turnstile.execute(widgetId, { action });
      } catch (err) {
        pendingResolve = null;
        pendingReject = null;
        reject(err instanceof Error ? err : new Error("Verification unavailable"));
      }
    });
  }

  window.SyncpediaTurnstile = { ready, getToken, isEnabled: () => Boolean(config?.enabled) };
  // Warm config in background; never block paint
  void ready();
})();
