#!/usr/bin/env node
/**
 * Builds data/seo.json + sitemap.xml from site HTML, courses, and blogs.
 * Run: node scripts/build-seo.js
 * Also called by the SEO LLM API after updates.
 */
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const SITE_URL = (process.env.SITE_URL || "https://syncpedia.in").replace(/\/$/, "");
const TODAY = new Date().toISOString().slice(0, 10);

const read = (p) => fs.readFileSync(p, "utf8");
const exists = (p) => fs.existsSync(p);

function stripHtml(s) {
  return String(s || "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}

function getTitleDesc(html) {
  const title = (html.match(/<title>([^<]*)<\/title>/i) || [])[1] || "";
  const desc = (html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']*)["']/i)
    || html.match(/<meta[^>]+content=["']([^"']*)["'][^>]+name=["']description["']/i)
    || [])[1] || "";
  return { title: stripHtml(title), description: stripHtml(desc) };
}

function loadCourses() {
  const file = path.join(ROOT, "js", "courses-data.js");
  if (!exists(file)) return [];
  const src = read(file);
  // Extract slug + title + blurb blocks roughly
  const courses = [];
  const re = /slug:\s*"([^"]+)"[\s\S]*?title:\s*"([^"]+)"[\s\S]*?blurb:\s*"([^"]*)"/g;
  let m;
  while ((m = re.exec(src))) {
    courses.push({ slug: m[1], title: m[2], blurb: m[3] });
  }
  return courses;
}

function listHtmlPages() {
  const pages = [];
  const rootFiles = fs.readdirSync(ROOT).filter((f) => f.endsWith(".html"));
  for (const f of rootFiles) {
    if (f === "style-guide.html") continue;
    pages.push({ key: f, file: path.join(ROOT, f), loc: f === "index.html" ? `${SITE_URL}/` : `${SITE_URL}/${f}` });
  }
  const blogsDir = path.join(ROOT, "blogs");
  if (exists(blogsDir)) {
    for (const f of fs.readdirSync(blogsDir).filter((x) => x.endsWith(".html"))) {
      pages.push({ key: `blogs/${f}`, file: path.join(blogsDir, f), loc: `${SITE_URL}/blogs/${f}` });
    }
  }
  return pages;
}

function buildSeoDb() {
  const pages = {};
  const defaults = {
    title: "Syncpedia  -  Learn without limits",
    description: "Expert-led courses, mentors, and career guidance from Syncpedia in Hyderabad.",
    ogImage: `${SITE_URL}/assets/syncpedia-logo.png`,
    robots: "index,follow"
  };

  for (const page of listHtmlPages()) {
    const html = read(page.file);
    const { title, description } = getTitleDesc(html);
    const isBlog = page.key.startsWith("blogs/");
    pages[page.key] = {
      title: title || defaults.title,
      description: description || defaults.description,
      canonical: page.loc,
      ogType: isBlog ? "article" : "website",
      ogImage: `${SITE_URL}/assets/syncpedia-logo.png`,
      robots: "index,follow",
      updatedAt: TODAY,
      jsonLd: isBlog
        ? {
            "@context": "https://schema.org",
            "@type": "Article",
            headline: title,
            description,
            mainEntityOfPage: page.loc,
            publisher: { "@type": "Organization", name: "Syncpedia", logo: `${SITE_URL}/assets/syncpedia-logo.png` }
          }
        : undefined
    };
  }

  for (const course of loadCourses()) {
    const loc = `${SITE_URL}/course-details.html?c=${encodeURIComponent(course.slug)}`;
    pages[`course:${course.slug}`] = {
      title: `${course.title} Course | Syncpedia`,
      description: course.blurb || `Learn ${course.title} with Syncpedia mentors in Hyderabad.`,
      canonical: loc,
      ogType: "website",
      ogImage: `${SITE_URL}/assets/courses/${course.slug}.png`,
      keywords: `${course.title}, Syncpedia, online course, Hyderabad`,
      updatedAt: TODAY,
      jsonLd: {
        "@context": "https://schema.org",
        "@type": "Course",
        name: course.title,
        description: course.blurb,
        provider: {
          "@type": "Organization",
          name: "Syncpedia",
          sameAs: SITE_URL
        },
        offers: {
          "@type": "Offer",
          category: "Paid",
          priceCurrency: "INR",
          price: "16000"
        },
        url: loc
      }
    };
  }

  // Mentors
  ["chandra", "tejasree", "akhil"].forEach((id) => {
    pages[`mentor:${id}`] = {
      title: `Mentor ${id} | Syncpedia`,
      description: "Meet Syncpedia faculty and learn with expert mentors.",
      canonical: `${SITE_URL}/mentor-details.html?id=${id}`,
      updatedAt: TODAY
    };
  });

  return {
    version: 1,
    siteUrl: SITE_URL,
    generatedAt: new Date().toISOString(),
    defaults,
    pages
  };
}

function buildSitemap(seoDb) {
  const urls = new Map();

  for (const page of listHtmlPages()) {
    urls.set(page.loc, { loc: page.loc, lastmod: TODAY, priority: page.key === "index.html" ? "1.0" : page.key.startsWith("blogs/") ? "0.6" : "0.8" });
  }
  for (const [key, entry] of Object.entries(seoDb.pages)) {
    if (key.startsWith("course:") && entry.canonical) {
      urls.set(entry.canonical, { loc: entry.canonical, lastmod: entry.updatedAt || TODAY, priority: "0.7" });
    }
  }

  const body = [...urls.values()]
    .map((u) => `  <url>\n    <loc>${u.loc}</loc>\n    <lastmod>${u.lastmod}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>${u.priority}</priority>\n  </url>`)
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`;
}

function mergeLlmOverrides(db) {
  const seoPath = path.join(ROOT, "data", "seo.json");
  if (!exists(seoPath)) return db;
  try {
    const prev = JSON.parse(read(seoPath));
    for (const [key, entry] of Object.entries(prev.pages || {})) {
      if (entry && entry.llmManaged) {
        db.pages[key] = { ...(db.pages[key] || {}), ...entry, llmManaged: true };
      }
    }
  } catch (_) {}
  return db;
}

function saveSeoDb(db) {
  const seoPath = path.join(ROOT, "data", "seo.json");
  fs.mkdirSync(path.join(ROOT, "data"), { recursive: true });
  db.generatedAt = new Date().toISOString();
  db.siteUrl = SITE_URL;
  fs.writeFileSync(seoPath, JSON.stringify(db, null, 2));
  fs.writeFileSync(path.join(ROOT, "sitemap.xml"), buildSitemap(db));
  return db;
}

function writeOutputs() {
  const fresh = mergeLlmOverrides(buildSeoDb());
  return saveSeoDb(fresh);
}

if (require.main === module) {
  const db = writeOutputs();
  console.log(`SEO built: ${Object.keys(db.pages).length} entries → data/seo.json + sitemap.xml`);
}

module.exports = { writeOutputs, buildSeoDb, saveSeoDb, mergeLlmOverrides, SITE_URL, ROOT };
