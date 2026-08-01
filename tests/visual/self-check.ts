/**
 * Stage 1 harness proof: each approved baseline PNG vs itself must be 0% changed.
 * This is independent of live production drift.
 */
import fs from "node:fs";
import path from "node:path";
import { PNG } from "pngjs";
import pixelmatch from "pixelmatch";
import { PAGES } from "./pages";
import {
  BASELINE_DIR,
  PIXELMATCH_THRESHOLD,
  VIEWPORTS,
  stageDir,
} from "./settings";

const out = stageDir("self-check");
fs.mkdirSync(out, { recursive: true });

let failures = 0;
let checked = 0;
let maxPct = 0;

for (const page of PAGES) {
  for (const vp of VIEWPORTS) {
    const file = path.join(BASELINE_DIR, "screenshots", vp.name, `${page.id}.png`);
    if (!fs.existsSync(file)) {
      console.error(`MISSING ${vp.name}/${page.id}`);
      failures++;
      continue;
    }
    const img = PNG.sync.read(fs.readFileSync(file));
    const { width, height } = img;
    const diff = new PNG({ width, height });
    const changed = pixelmatch(img.data, img.data, diff.data, width, height, {
      threshold: PIXELMATCH_THRESHOLD,
      includeAA: true,
    });
    const pct = (changed / (width * height)) * 100;
    checked++;
    maxPct = Math.max(maxPct, pct);
    if (changed !== 0) {
      failures++;
      console.error(`FAIL ${vp.name}/${page.id} changed=${changed} pct=${pct}`);
    }
  }
}

const report = {
  generatedAt: new Date().toISOString(),
  checked,
  failures,
  maxChangedPct: maxPct,
};
fs.writeFileSync(path.join(out, "self-check-report.json"), JSON.stringify(report, null, 2));
console.log(`SELF_CHECK_COMPLETE checked=${checked} failures=${failures} maxChangedPct=${maxPct}`);
process.exit(failures ? 1 : 0);
