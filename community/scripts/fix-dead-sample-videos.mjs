#!/usr/bin/env node
/**
 * Replace dead Google sample MP4s with a working public sample.
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { neon } from "@neondatabase/serverless";

function loadEnv() {
  try {
    const raw = readFileSync(resolve(process.cwd(), ".env"), "utf8");
    for (const line of raw.split("\n")) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const eq = trimmed.indexOf("=");
      if (eq < 1) continue;
      const key = trimmed.slice(0, eq).trim();
      let val = trimmed.slice(eq + 1).trim();
      if (
        (val.startsWith('"') && val.endsWith('"')) ||
        (val.startsWith("'") && val.endsWith("'"))
      ) {
        val = val.slice(1, -1);
      }
      if (!process.env[key]) process.env[key] = val;
    }
  } catch {
    /* no .env */
  }
}

loadEnv();

const OLD_HOST = "commondatastorage.googleapis.com";
const NEW_URL = "https://www.w3schools.com/html/mov_bbb.mp4";

if (!process.env.DATABASE_URL) {
  console.error("DATABASE_URL missing");
  process.exit(1);
}

const sql = neon(process.env.DATABASE_URL);

function rewriteUrl(u) {
  if (!u || typeof u !== "string") return u;
  if (u.includes(OLD_HOST)) return NEW_URL;
  return u;
}

function rewriteLinks(raw) {
  if (!raw) return raw;
  try {
    const parsed = typeof raw === "string" ? JSON.parse(raw) : raw;
    if (!Array.isArray(parsed)) return raw;
    const next = parsed.map((l) => ({
      ...l,
      url: rewriteUrl(l.url || l.href || ""),
    }));
    return JSON.stringify(next);
  } catch {
    return typeof raw === "string" ? rewriteUrl(raw) : raw;
  }
}

const rows = await sql`
  SELECT id, title, url, video_url, class_links
  FROM courses
  WHERE coalesce(url,'') ILIKE ${"%" + OLD_HOST + "%"}
     OR coalesce(video_url,'') ILIKE ${"%" + OLD_HOST + "%"}
     OR coalesce(class_links,'') ILIKE ${"%" + OLD_HOST + "%"}
`;

console.log("matched courses:", rows.length);
for (const r of rows) {
  const url = rewriteUrl(r.url);
  const video_url = rewriteUrl(r.video_url);
  const class_links = rewriteLinks(r.class_links);
  await sql`
    UPDATE courses
    SET url = ${url},
        video_url = ${video_url},
        class_links = ${class_links}
    WHERE id = ${r.id}
  `;
  console.log("updated", r.id, r.title);
}
console.log("done");
