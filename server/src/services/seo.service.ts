import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { getEnv } from "../config/env.js";

const require = createRequire(path.join(process.cwd(), "package.json"));

function buildSeo() {
  // Legacy CommonJS SEO builder — keep until scripts are converted.
  return require("../../../scripts/build-seo.js") as {
    writeOutputs: () => any;
    saveSeoDb: (db: any) => any;
    ROOT: string;
    SITE_URL: string;
  };
}

export function seoPath(): string {
  return path.join(getEnv().ROOT, "data", "seo.json");
}

export function readSeoDb(): any {
  const p = seoPath();
  if (!fs.existsSync(p)) buildSeo().writeOutputs();
  return JSON.parse(fs.readFileSync(p, "utf8"));
}

export function normalizePathKey(input: unknown): string {
  let p = String(input || "").trim();
  p = p.replace(/^https?:\/\/[^/]+/i, "").replace(/^\//, "");
  if (!p || p === "/") return "index.html";
  if (p.endsWith("/")) p += "index.html";
  return p;
}

export async function callLlm(prompt: string): Promise<Record<string, string>> {
  const { LLM_API_URL, LLM_API_KEY, LLM_MODEL } = getEnv();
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
      ogDescription: baseDesc.slice(0, 155),
    };
  }

  const res = await fetch(LLM_API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${LLM_API_KEY}`,
    },
    body: JSON.stringify({
      model: LLM_MODEL,
      temperature: 0.4,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content:
            "You are Syncpedia's SEO engine. Return ONLY valid JSON with keys: title, description, keywords, ogTitle, ogDescription. Titles <= 60 chars. Descriptions <= 155 chars. Include Syncpedia + Hyderabad when natural. No markdown.",
        },
        { role: "user", content: prompt },
      ],
    }),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`LLM error ${res.status}: ${text.slice(0, 300)}`);
  }
  const data = (await res.json()) as any;
  const content = data.choices?.[0]?.message?.content || data.output_text || data.content || "{}";
  return typeof content === "string" ? JSON.parse(content) : content;
}

export function rebuildSeo() {
  const db = buildSeo().writeOutputs();
  return { ok: true as const, pages: Object.keys(db.pages).length };
}

export function updateSeoEntry(body: any) {
  const { saveSeoDb } = buildSeo();
  const key = normalizePathKey(body.path);
  const db = readSeoDb();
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
    note: body.instruction || prev.note || "",
  };
  const saved = saveSeoDb(db);
  return { ok: true as const, path: key, entry: saved.pages[key] };
}

export async function autoSeoEntry(body: any) {
  const { saveSeoDb } = buildSeo();
  const { LLM_API_URL, LLM_API_KEY, LLM_MODEL } = getEnv();
  const key = normalizePathKey(body.path);
  const db = readSeoDb();
  const prev = db.pages[key] || { ...(db.defaults || {}) };
  const prompt = [
    `PAGE_PATH: ${key}`,
    `PAGE_TITLE: ${prev.title || ""}`,
    `PAGE_DESCRIPTION: ${prev.description || ""}`,
    `INSTRUCTION: ${body.instruction || "Improve SEO title and meta description for higher CTR while staying accurate."}`,
    `EXTRA_CONTENT: ${(body.content || "").slice(0, 2000)}`,
    "Brand: Syncpedia. Location: Madhapur, Hyderabad. Audience: students and career switchers in India.",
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
    llmModel: LLM_API_KEY ? LLM_MODEL : "local-fallback",
  };
  const saved = saveSeoDb(db);
  return {
    ok: true as const,
    path: key,
    entry: saved.pages[key],
    llmConfigured: Boolean(LLM_API_URL && LLM_API_KEY),
  };
}

export function seoHealth() {
  const env = getEnv();
  return {
    ok: true as const,
    siteUrl: env.SITE_URL,
    llmConfigured: Boolean(env.LLM_API_URL && env.LLM_API_KEY),
    port: env.SEO_API_PORT,
  };
}
