/**
 * Capture candidate screenshots + computed styles without overwriting the approved baseline.
 *
 * Usage:
 *   VISUAL_STAGE=stage1-verify npm run visual:capture
 *   VISUAL_BASE_URL=http://127.0.0.1:4173 VISUAL_STAGE=local npm run visual:capture
 *
 * Default source: live production URLs from the page inventory (same as Stage 0).
 */
import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";
import { PAGES, resolvePageUrl, type PageDef } from "./pages";
import { extractDesign, prepareForVisualCapture } from "./prepare";
import {
  VIEWPORTS,
  candidateAnimations,
  candidateShots,
  candidateStyles,
  stageDir,
} from "./settings";

async function main(): Promise<void> {
  const stage = process.env.VISUAL_STAGE || "candidate";
  const baseOverride = process.env.VISUAL_BASE_URL || undefined;
  const onlyId = process.env.VISUAL_ONLY || undefined;
  const out = stageDir(stage);
  const shots = candidateShots(stage);

  fs.mkdirSync(shots, { recursive: true });
  for (const v of VIEWPORTS) fs.mkdirSync(path.join(shots, v.name), { recursive: true });

  const pages = onlyId
    ? PAGES.filter((p) => p.id === onlyId || p.file.includes(onlyId))
    : PAGES;
  if (!pages.length) {
    console.error(`No pages matched VISUAL_ONLY=${onlyId}`);
    process.exit(1);
  }

  const browser = await chromium.launch({ headless: true });
  const results = {
    generatedAt: new Date().toISOString(),
    source: baseOverride || "live production",
    stage,
    pages,
    viewports: VIEWPORTS,
    captures: [] as Record<string, unknown>[],
    failures: [] as Record<string, unknown>[],
  };
  const animationInventory = {
    generatedAt: results.generatedAt,
    stage,
    captures: [] as Record<string, unknown>[],
  };

  async function capture(
    pageDef: PageDef,
    viewport: (typeof VIEWPORTS)[number],
  ): Promise<void> {
    const context = await browser.newContext({
      viewport: { width: viewport.width, height: viewport.height },
      deviceScaleFactor: 1,
      colorScheme: "light",
      reducedMotion: "no-preference",
    });
    const page = await context.newPage();
    page.setDefaultTimeout(20_000);
    const url = resolvePageUrl(pageDef, baseOverride);
    try {
      const response = await page.goto(url, { waitUntil: "domcontentloaded", timeout: 30_000 });
      await prepareForVisualCapture(page);
      const design = await extractDesign(page);
      const filename = `${pageDef.id}.png`;
      await page.screenshot({
        path: path.join(shots, viewport.name, filename),
        fullPage: true,
        animations: "disabled",
      });
      results.captures.push({
        pageId: pageDef.id,
        file: pageDef.file,
        url,
        viewport: viewport.name,
        httpStatus: response?.status() ?? null,
        screenshot: path.relative(process.cwd(), path.join(shots, viewport.name, filename)),
        design,
      });
      animationInventory.captures.push({
        pageId: pageDef.id,
        viewport: viewport.name,
        transitions: design.transitions,
        animations: design.animations,
        keyframes: design.keyframes,
      });
      console.log(
        `CAPTURED ${results.captures.length}/${pages.length * VIEWPORTS.length} ${viewport.name} ${pageDef.file}`,
      );
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      results.failures.push({
        pageId: pageDef.id,
        file: pageDef.file,
        url,
        viewport: viewport.name,
        error: message,
      });
      console.error(`FAILED ${viewport.name} ${pageDef.file}: ${message}`);
    } finally {
      await context.close();
    }
  }

  for (const pageDef of pages) {
    await Promise.all(VIEWPORTS.map((v) => capture(pageDef, v)));
  }
  await browser.close();

  fs.writeFileSync(candidateStyles(stage), JSON.stringify(results, null, 2));
  fs.writeFileSync(candidateAnimations(stage), JSON.stringify(animationInventory, null, 2));
  fs.writeFileSync(
    path.join(out, "capture-summary.json"),
    JSON.stringify(
      {
        generatedAt: results.generatedAt,
        stage,
        source: results.source,
        captureCount: results.captures.length,
        failures: results.failures,
      },
      null,
      2,
    ),
  );

  console.log(
    `CAPTURE_COMPLETE stage=${stage} captures=${results.captures.length} failures=${results.failures.length}`,
  );
  if (results.failures.length) process.exit(1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
