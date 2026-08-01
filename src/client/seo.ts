/* Applies SEO from /data/seo.json + injects Organization/LocalBusiness JSON-LD.
   LLM SEO API can rewrite seo.json in real time; this script picks it up on load. */
(() => {
  const cfg = window.SYNCPEDIA_TRACKING || {};
  const siteUrl = (cfg.siteUrl || "https://syncpedia.in").replace(/\/$/, "");

  const pathKey = () => {
    let path = location.pathname.replace(/\\/g, "/");
    if (path.endsWith("/")) path += "index.html";
    const file = path.split("/").pop() || "index.html";
    // blogs/foo.html -> blogs/foo.html ; root pages keep filename
    if (path.includes("/blogs/")) return `blogs/${file}`;
    if (file === "" || file === "/") return "index.html";
    return file;
  };

  const upsertMeta = (attr: string, key: string, value: unknown) => {
    if (!value) return;
    let el = document.head.querySelector(`meta[${attr}="${key}"]`);
    if (!el) {
      el = document.createElement("meta");
      el.setAttribute(attr, key);
      document.head.appendChild(el);
    }
    el.setAttribute("content", String(value));
  };

  const upsertLink = (rel: string, href: string) => {
    if (!href) return;
    let el = document.head.querySelector(`link[rel="${rel}"]`);
    if (!el) {
      el = document.createElement("link");
      el.setAttribute("rel", rel);
      document.head.appendChild(el);
    }
    el.setAttribute("href", href);
  };

  const setJsonLd = (id: string, data: unknown) => {
    let el = document.getElementById(id);
    if (!el) {
      el = document.createElement("script");
      (el as HTMLScriptElement).type = "application/ld+json";
      el.id = id;
      document.head.appendChild(el);
    }
    el.textContent = JSON.stringify(data);
  };

  const applyPageSeo = (entry: Record<string, unknown> | null | undefined) => {
    if (!entry) return;
    if (entry.title) document.title = String(entry.title);
    if (entry.description) upsertMeta("name", "description", entry.description);
    if (entry.keywords) upsertMeta("name", "keywords", entry.keywords);
    if (entry.robots) upsertMeta("name", "robots", entry.robots);

    const canonical = String(
      entry.canonical || `${siteUrl}/${pathKey() === "index.html" ? "" : pathKey()}`,
    );
    upsertLink("canonical", canonical.replace(/index\.html$/, ""));

    const ogTitle = entry.ogTitle || entry.title;
    const ogDesc = entry.ogDescription || entry.description;
    const ogImage = entry.ogImage || `${siteUrl}/assets/syncpedia-logo.png`;
    const ogUrl = entry.ogUrl || canonical;

    upsertMeta("property", "og:type", entry.ogType || "website");
    upsertMeta("property", "og:site_name", "Syncpedia");
    upsertMeta("property", "og:title", ogTitle);
    upsertMeta("property", "og:description", ogDesc);
    upsertMeta("property", "og:image", ogImage);
    upsertMeta("property", "og:url", ogUrl);
    upsertMeta("name", "twitter:card", "summary_large_image");
    upsertMeta("name", "twitter:title", ogTitle);
    upsertMeta("name", "twitter:description", ogDesc);
    upsertMeta("name", "twitter:image", ogImage);

    if (entry.jsonLd) setJsonLd("seo-page-jsonld", entry.jsonLd);
  };

  const org = cfg.organization || {};
  setJsonLd("seo-org-jsonld", {
    "@context": "https://schema.org",
    "@type": ["Organization", "EducationalOrganization", "LocalBusiness"],
    name: org.name || "Syncpedia",
    legalName: org.legalName || "Syncpedia Technologies",
    url: siteUrl,
    logo: `${siteUrl}/assets/syncpedia-logo.png`,
    email: org.email,
    telephone: org.phone,
    sameAs: org.sameAs || [],
    address: {
      "@type": "PostalAddress",
      ...(org.address || {})
    },
    areaServed: "IN",
    priceRange: "₹₹"
  });

  const key = pathKey();
  const fetchUrl = location.pathname.includes("/blogs/") ? "../data/seo.json" : "data/seo.json";

  fetch(`${fetchUrl}?v=${Date.now()}`, { cache: "no-store" })
    .then((r) => (r.ok ? r.json() : null))
    .then((db) => {
      if (!db || !db.pages) return;
      let entry = db.pages[key];

      // Course detail pages: course-details.html?c=slug
      if (!entry && /course-details\.html/i.test(key)) {
        const slug = new URLSearchParams(location.search).get("c");
        if (slug && db.pages[`course:${slug}`]) entry = db.pages[`course:${slug}`];
      }

      // Mentor detail
      if (!entry && /mentor-details\.html/i.test(key)) {
        const id = new URLSearchParams(location.search).get("id");
        if (id && db.pages[`mentor:${id}`]) entry = db.pages[`mentor:${id}`];
      }

      applyPageSeo(entry || db.defaults || null);

      // Contact FAQ schema if present on page
      if (/contact\.html/i.test(key)) {
        const faqs = [...document.querySelectorAll(".faq-question")].map((btn) => ({
          "@type": "Question",
          name: btn.getAttribute("data-title") || btn.textContent.trim(),
          acceptedAnswer: {
            "@type": "Answer",
            text: btn.getAttribute("data-answer") || ""
          }
        })).filter((f) => f.name && f.acceptedAnswer.text);
        if (faqs.length) {
          setJsonLd("seo-faq-jsonld", {
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: faqs
          });
        }
      }
    })
    .catch(() => {});
})();
