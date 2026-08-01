/**
 * TROY Syncpedia embed — paste on EVERY syncpedia.in page (before </body>).
 *
 * Sends REAL browser data into TROY:
 *  - pageviews (path, title, referrer, UTM)
 *  - contact form leads (auto-binds forms with data-troy-lead or #troy-lead-form)
 *  - optional custom events via window.TroySyncpedia.track(...)
 *
 * Configure Troy base URL once:
 *   <script>
 *     window.TROY_API = "https://YOUR-PUBLIC-TROY-HOST"; // or http://127.0.0.1:5199 while testing
 *   </script>
 *   <script src="https://YOUR-PUBLIC-TROY-HOST/troy-syncpedia.js" defer></script>
 *
 * Or self-host this file on syncpedia.in and set TROY_API to your TROY server.
 */
(function () {
  "use strict";

  var SITE = "syncpedia";
  var api =
    (typeof window !== "undefined" && window.TROY_API) ||
    (document.currentScript &&
      document.currentScript.getAttribute("data-troy-api")) ||
    "";

  if (!api) {
    // Try same-origin proxy path if the site reverse-proxies /troy-api → TROY
    api = "";
  }

  function base() {
    return String(api || "").replace(/\/$/, "");
  }

  function utmFromLocation() {
    try {
      var p = new URLSearchParams(window.location.search);
      var out = {};
      ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content"].forEach(
        function (k) {
          var v = p.get(k);
          if (v) out[k.replace(/^utm_/, "")] = v;
        }
      );
      return out;
    } catch (e) {
      return {};
    }
  }

  function post(path, body) {
    var url = base() + path;
    if (!base()) {
      console.warn("[TroySyncpedia] Set window.TROY_API to your TROY server URL");
      return Promise.resolve({ ok: false, error: "TROY_API missing" });
    }
    return fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
      mode: "cors",
      credentials: "omit",
      keepalive: true,
    })
      .then(function (r) {
        return r.json().then(function (j) {
          return { ok: r.ok, status: r.status, body: j };
        });
      })
      .catch(function (e) {
        return { ok: false, error: String(e && e.message ? e.message : e) };
      });
  }

  function pageview() {
    return post("/api/troy/site/event", {
      site: SITE,
      type: "pageview",
      path: location.pathname + location.search,
      title: document.title || "",
      referrer: document.referrer || "",
      utm: utmFromLocation(),
      meta: {
        language: document.documentElement.lang || "",
        screen: window.screen
          ? window.screen.width + "x" + window.screen.height
          : "",
      },
    });
  }

  function track(name, meta) {
    return post("/api/troy/site/event", {
      site: SITE,
      type: "custom",
      path: location.pathname + location.search,
      title: document.title || "",
      referrer: document.referrer || "",
      utm: utmFromLocation(),
      meta: Object.assign({ name: String(name || "event") }, meta || {}),
    });
  }

  function sendLead(fields) {
    return post("/api/troy/site/lead", {
      site: SITE,
      name: fields.name || "",
      email: fields.email || "",
      phone: fields.phone || "",
      message: fields.message || fields.notes || "",
      path: location.pathname + location.search,
      referrer: document.referrer || "",
      utm: utmFromLocation(),
      extra: fields.extra || {},
    }).then(function (res) {
      // Mirror into marketing pixels / GTM when present (retargeting)
      if (res && res.ok) {
        try {
          if (window.dataLayer) {
            window.dataLayer.push({
              event: "troy_lead_ok",
              troy_site: SITE,
              path: location.pathname,
            });
          }
          if (typeof window.gtag === "function") {
            window.gtag("event", "generate_lead", { method: "troy_embed" });
          }
          if (typeof window.fbq === "function") {
            window.fbq("track", "Lead");
          }
        } catch (e) {}
      }
      return res;
    });
  }

  function pick(form, names) {
    for (var i = 0; i < names.length; i++) {
      var el =
        form.querySelector('[name="' + names[i] + '"]') ||
        form.querySelector("#" + names[i]);
      if (el && el.value) return String(el.value).trim();
    }
    return "";
  }

  function bindForms() {
    var forms = document.querySelectorAll(
      "form[data-troy-lead], form#troy-lead-form, form.troy-lead"
    );
    forms.forEach(function (form) {
      if (form.__troyBound) return;
      form.__troyBound = true;
      form.addEventListener("submit", function (ev) {
        // Always capture; do not block native submit unless data-troy-prevent is set
        var payload = {
          name: pick(form, ["name", "full_name", "fullname", "your-name"]),
          email: pick(form, ["email", "mail", "your-email"]),
          phone: pick(form, ["phone", "mobile", "tel", "whatsapp", "your-phone"]),
          message: pick(form, ["message", "msg", "notes", "comment", "your-message"]),
          extra: {},
        };
        Array.prototype.forEach.call(form.elements, function (el) {
          if (!el.name || !el.value) return;
          if (["name", "email", "phone", "message", "password"].indexOf(el.name) >= 0)
            return;
          payload.extra[el.name] = String(el.value).slice(0, 500);
        });
        sendLead(payload).then(function (res) {
          if (res && res.ok) {
            form.dispatchEvent(
              new CustomEvent("troy:lead-ok", { detail: res.body })
            );
          } else {
            form.dispatchEvent(
              new CustomEvent("troy:lead-fail", { detail: res })
            );
          }
        });
        if (form.getAttribute("data-troy-prevent") === "1") {
          ev.preventDefault();
        }
      });
    });
  }

  function boot() {
    pageview();
    bindForms();
    // Re-bind for SPAs / late forms
    setTimeout(bindForms, 1500);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }

  window.TroySyncpedia = {
    pageview: pageview,
    track: track,
    sendLead: sendLead,
    bindForms: bindForms,
    version: "1.0.0",
  };
})();
