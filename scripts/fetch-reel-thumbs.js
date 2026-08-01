#!/usr/bin/env node
/**
 * Prefetch Instagram reel thumbnails into assets/reels/{shortcode}.jpg
 * Usage: npm run reels:thumbs
 * Requires network. Reads js/reels-data.js SYNCPEDIA_REELS urls.
 */
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const ROOT = path.resolve(__dirname, "..");
const dataFile = path.join(ROOT, "js", "reels-data.js");
const outDir = path.join(ROOT, "assets", "reels");
fs.mkdirSync(outDir, { recursive: true });

const sandbox = { window: {} };
vm.runInNewContext(fs.readFileSync(dataFile, "utf8"), sandbox);
const reels = sandbox.window.SYNCPEDIA_REELS || [];

function shortcode(url) {
  const m = String(url || "").match(/instagram\.com\/(?:reel|p|tv)\/([A-Za-z0-9_-]+)/i);
  return m ? m[1] : "";
}

(async () => {
  let saved = 0;
  for (const item of reels) {
    if (!item.url) {
      console.log("skip (no url):", item.name);
      continue;
    }
    const code = shortcode(item.url);
    if (!code) {
      console.log("skip (bad url):", item.url);
      continue;
    }
    const dest = path.join(outDir, `${code}.jpg`);
    if (fs.existsSync(dest) && !process.env.FORCE) {
      console.log("cached:", code);
      continue;
    }
    try {
      const oembed = `https://www.instagram.com/api/v1/oembed/?url=${encodeURIComponent(item.url)}&omitscript=true`;
      const igRes = await fetch(oembed, {
        headers: { "User-Agent": "Mozilla/5.0 (compatible; SyncpediaBot/1.0)" }
      });
      if (!igRes.ok) throw new Error(`oEmbed ${igRes.status}`);
      const data = await igRes.json();
      if (!data.thumbnail_url) throw new Error("no thumbnail_url");
      const imgRes = await fetch(data.thumbnail_url);
      if (!imgRes.ok) throw new Error(`image ${imgRes.status}`);
      fs.writeFileSync(dest, Buffer.from(await imgRes.arrayBuffer()));
      saved += 1;
      console.log("saved:", dest);
    } catch (err) {
      console.error("fail:", item.name, err.message);
    }
  }
  console.log(`Done. Saved ${saved} thumbnails → assets/reels/`);
})();
