/**
 * Syncpedia SEO LLM API  -  real-time add/edit SEO + regenerate sitemap.
 *
 * Start:  npm run seo:api
 * Health: GET  /api/seo/health
 * Read:   GET  /api/seo
 * Update: POST /api/seo/update   { path, title?, description?, keywords?, instruction? }
 * Auto:   POST /api/seo/auto     { path, instruction?, content? }  → LLM rewrite
 * Rebuild:POST /api/seo/rebuild
 *
 * Header: X-SEO-TOKEN: <SEO_ADMIN_TOKEN>
 * Env:    LLM_API_URL, LLM_API_KEY, LLM_MODEL, SITE_URL, SEO_ADMIN_TOKEN, SEO_API_PORT
 */
const fs = require("fs");
const path = require("path");
const http = require("http");
const { writeOutputs, saveSeoDb, ROOT, SITE_URL } = require("../scripts/build-seo");

const PORT = Number(process.env.SEO_API_PORT || 8787);
const TOKEN = process.env.SEO_ADMIN_TOKEN || "syncpedia-seo-dev-token";
const LLM_API_URL = process.env.LLM_API_URL || "";
const LLM_API_KEY = process.env.LLM_API_KEY || "";
const LLM_MODEL = process.env.LLM_MODEL || "gpt-4o-mini";
const seoPath = path.join(ROOT, "data", "seo.json");

function readSeo() {
  if (!fs.existsSync(seoPath)) writeOutputs();
  return JSON.parse(fs.readFileSync(seoPath, "utf8"));
}

function json(res, code, body) {
  res.writeHead(code, {
    "Content-Type": "application/json",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type, X-SEO-TOKEN",
    "Access-Control-Allow-Methods": "GET,POST,OPTIONS"
  });
  res.end(JSON.stringify(body));
}

function checkAuth(req) {
  return req.headers["x-seo-token"] === TOKEN;
}

async function readBody(req) {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const raw = Buffer.concat(chunks).toString("utf8");
  return raw ? JSON.parse(raw) : {};
}

function normalizePathKey(input) {
  let p = String(input || "").trim();
  p = p.replace(/^https?:\/\/[^/]+/i, "").replace(/^\//, "");
  if (!p || p === "/") return "index.html";
  if (p.endsWith("/")) p += "index.html";
  return p;
}

async function callLlm(prompt) {
  if (!LLM_API_URL || !LLM_API_KEY) {
    const titleMatch = prompt.match(/PAGE_TITLE:\s*(.*)/i);
    const descMatch = prompt.match(/PAGE_DESCRIPTION:\s*(.*)/i);
    const pathMatch = prompt.match(/PAGE_PATH:\s*(.*)/i);
    const baseTitle = (titleMatch?.[1] || "Syncpedia").trim();
    const baseDesc = (descMatch?.[1] || "Learn with Syncpedia mentors.").trim();
    const pagePath = (pathMatch?.[1] || "").trim();
    return {
      title: `${baseTitle.replace(/\s*\|\s*Syncpedia$/i, "")} | Syncpedia`.slice(0, 60),
      description: `${baseDesc} Expert-led training in Madhapur, Hyderabad.`.slice(0, 155),
      keywords: `Syncpedia, ${pagePath.replace(/[\/.html]/g, " ")}, courses, Hyderabad`,
      ogTitle: baseTitle.slice(0, 60),
      ogDescription: baseDesc.slice(0, 155)
    };
  }

  const res = await fetch(LLM_API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${LLM_API_KEY}`
    },
    body: JSON.stringify({
      model: LLM_MODEL,
      temperature: 0.4,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content:
            "You are Syncpedia's SEO engine. Return ONLY valid JSON with keys: title, description, keywords, ogTitle, ogDescription. Titles <= 60 chars. Descriptions <= 155 chars. Include Syncpedia + Hyderabad when natural. No markdown."
        },
        { role: "user", content: prompt }
      ]
    })
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`LLM error ${res.status}: ${text.slice(0, 300)}`);
  }
  const data = await res.json();
  const content = data.choices?.[0]?.message?.content || data.output_text || data.content || "{}";
  return typeof content === "string" ? JSON.parse(content) : content;
}

const server = http.createServer(async (req, res) => {
  try {
    if (req.method === "OPTIONS") return json(res, 204, {});
    const url = new URL(req.url, `http://localhost:${PORT}`);

    if (req.method === "GET" && url.pathname === "/api/seo/health") {
      return json(res, 200, {
        ok: true,
        siteUrl: SITE_URL,
        llmConfigured: Boolean(LLM_API_URL && LLM_API_KEY),
        port: PORT
      });
    }

    if (req.method === "GET" && url.pathname === "/api/seo") {
      return json(res, 200, readSeo());
    }

    if (req.method === "POST" && url.pathname === "/api/seo/rebuild") {
      if (!checkAuth(req)) return json(res, 401, { ok: false, error: "Unauthorized" });
      const db = writeOutputs();
      return json(res, 200, { ok: true, pages: Object.keys(db.pages).length });
    }

    if (req.method === "POST" && url.pathname === "/api/seo/update") {
      if (!checkAuth(req)) return json(res, 401, { ok: false, error: "Unauthorized" });
      const body = await readBody(req);
      const key = normalizePathKey(body.path);
      const db = readSeo();
      const prev = db.pages[key] || { ...(db.defaults || {}) };
      db.pages[key] = {
        ...prev,
        title: body.title || prev.title,
        description: body.description || prev.description,
        keywords: body.keywords || prev.keywords,
        ogTitle: body.ogTitle || body.title || prev.ogTitle,
        ogDescription: body.ogDescription || body.description || prev.ogDescription,
        ogImage: body.ogImage || prev.ogImage,
        robots: body.robots || prev.robots || "index,follow",
        updatedAt: new Date().toISOString().slice(0, 10),
        llmManaged: true,
        note: body.instruction || prev.note || ""
      };
      const saved = saveSeoDb(db);
      return json(res, 200, { ok: true, path: key, entry: saved.pages[key] });
    }

    if (req.method === "POST" && url.pathname === "/api/seo/auto") {
      if (!checkAuth(req)) return json(res, 401, { ok: false, error: "Unauthorized" });
      const body = await readBody(req);
      const key = normalizePathKey(body.path);
      const db = readSeo();
      const prev = db.pages[key] || { ...(db.defaults || {}) };
      const prompt = [
        `PAGE_PATH: ${key}`,
        `PAGE_TITLE: ${prev.title || ""}`,
        `PAGE_DESCRIPTION: ${prev.description || ""}`,
        `INSTRUCTION: ${body.instruction || "Improve SEO title and meta description for higher CTR while staying accurate."}`,
        `EXTRA_CONTENT: ${(body.content || "").slice(0, 2000)}`,
        "Brand: Syncpedia. Location: Madhapur, Hyderabad. Audience: students and career switchers in India."
      ].join("\n");

      const llm = await callLlm(prompt);
      db.pages[key] = {
        ...prev,
        title: llm.title || prev.title,
        description: llm.description || prev.description,
        keywords: llm.keywords || prev.keywords,
        ogTitle: llm.ogTitle || llm.title || prev.ogTitle,
        ogDescription: llm.ogDescription || llm.description || prev.ogDescription,
        updatedAt: new Date().toISOString().slice(0, 10),
        llmManaged: true,
        llmModel: LLM_API_KEY ? LLM_MODEL : "local-fallback"
      };
      const saved = saveSeoDb(db);
      return json(res, 200, {
        ok: true,
        path: key,
        entry: saved.pages[key],
        llmConfigured: Boolean(LLM_API_URL && LLM_API_KEY)
      });
    }

    return json(res, 404, { ok: false, error: "Not found" });
  } catch (err) {
    console.error("SEO API error:", err);
    return json(res, 500, { ok: false, error: "Something went wrong. Please try again shortly." });
  }
});

server.listen(PORT, () => {
  console.log(`Syncpedia SEO API on http://localhost:${PORT}`);
  console.log(`LLM configured: ${Boolean(LLM_API_URL && LLM_API_KEY)}`);
  console.log(`Auth header: X-SEO-TOKEN: ${TOKEN}`);
});
