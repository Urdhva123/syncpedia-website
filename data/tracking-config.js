/* Public tracking + SEO site config.
   Fill META_PIXEL_ID when ready. LLM keys stay in server/.env only. */
window.SYNCPEDIA_TRACKING = {
  siteUrl: "https://www.syncpedia.in",
  gaId: "G-43BR9LDM8X",
  metaPixelId: "", // e.g. "123456789012345"
  googleAdsId: "", // e.g. "AW-XXXXXXXXX"
  appsApi: (typeof location !== "undefined" && /^(localhost|127\.0\.0\.1)$/.test(location.hostname))
    ? "http://localhost:8790"
    : "https://api.syncpedia.in",
  /** TROY CEO OS host (Vite app). Local: http://127.0.0.1:5173 — set public URL when Troy is deployed. */
  troyApi: (typeof location !== "undefined" && /^(localhost|127\.0\.0\.1)$/.test(location.hostname))
    ? "http://127.0.0.1:5173"
    : (window.TROY_API || ""),
  organization: {
    name: "Syncpedia",
    legalName: "Syncpedia Technologies",
    email: "hr@syncpedia.in",
    phone: "+91-9032452123",
    sameAs: [
      "https://www.instagram.com/syncpedia.technologies"
    ],
    address: {
      streetAddress: "4th Floor, Plot No. 853, Road No. 45, Madhapur",
      addressLocality: "Hyderabad",
      addressRegion: "Telangana",
      postalCode: "500081",
      addressCountry: "IN"
    }
  }
};
if (window.SYNCPEDIA_TRACKING.troyApi && !window.TROY_API) {
  window.TROY_API = window.SYNCPEDIA_TRACKING.troyApi;
}
