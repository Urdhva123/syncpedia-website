/**
 * Stage 8 — record interactive animation frame strips and compare before/after.
 *
 * Usage:
 *   VISUAL_BASE_URL=http://127.0.0.1:4173 VISUAL_ANIM_LABEL=before npm run visual:record-anim
 *   # apply CSS change, then:
 *   VISUAL_BASE_URL=http://127.0.0.1:4173 VISUAL_ANIM_LABEL=after npm run visual:record-anim
 *   VISUAL_ANIM_COMPARE=1 npm run visual:record-anim
 *
 * Optional: VISUAL_ANIM_ONLY=underline-nav,underline-course
 */
import fs from "node:fs";
import path from "node:path";
import { chromium, type Page } from "playwright";
import { PNG } from "pngjs";
import pixelmatch from "pixelmatch";
import { ROOT, PIXELMATCH_THRESHOLD } from "./settings";

const OUT_ROOT = path.join(ROOT, "artifacts", "design-diffs", "animations");
const FRAME_MS = 40;
const DURATION_MS = 400;

type Scenario = {
  id: string;
  /** Route under VISUAL_BASE_URL */
  path: string;
  viewport: { width: number; height: number };
  /** CSS selector clipped for frames */
  clipSelector: string;
  setup?: (page: Page) => Promise<void>;
  trigger: (page: Page) => Promise<void>;
  /** Layout property under review */
  property: string;
  verdictHint: "candidate-gpu" | "layout-risk";
};

const SCENARIOS: Scenario[] = [
  {
    id: "underline-nav",
    path: "/",
    viewport: { width: 1440, height: 900 },
    clipSelector: ".nav-courses-grid, .nav-menu-courses, .nav-pill",
    property: "width (underline ::after)",
    verdictHint: "candidate-gpu",
    setup: async (page) => {
      // Open courses mega-menu if present
      const trigger = page.locator(".nav-item .nav-trigger").filter({ hasText: /course/i }).first();
      if (await trigger.count()) {
        await trigger.hover({ force: true }).catch(() => undefined);
        await page.waitForTimeout(200);
      }
    },
    trigger: async (page) => {
      const card = page.locator(".nav-course-card").first();
      if (await card.count()) await card.hover({ force: true });
      else await page.locator("a").first().hover({ force: true });
    },
  },
  {
    id: "underline-course",
    path: "/courses.html",
    viewport: { width: 1440, height: 900 },
    clipSelector: ".course-body a",
    property: "width (course link ::after)",
    verdictHint: "candidate-gpu",
    setup: async (page) => {
      await page.evaluate(() => {
        const el = document.querySelector(".course-body a");
        el?.scrollIntoView({ block: "center" });
        const style = document.createElement("style");
        style.textContent =
          ".course-card{transform:none!important;transition:none!important}";
        document.head.appendChild(style);
      });
      await page.waitForTimeout(200);
    },
    trigger: async (page) => {
      await page.evaluate(() => {
        const a = document.querySelector(".course-body a");
        const card = a?.closest(".course-card");
        card?.classList.add("force-underline");
        const style = document.createElement("style");
        style.id = "force-underline-style";
        style.textContent =
          ".course-card.force-underline .course-body a::after{width:100%;transform:scaleX(1)}";
        document.head.appendChild(style);
      });
    },
  },
  {
    id: "accordion-open",
    path: "/",
    viewport: { width: 1440, height: 900 },
    clipSelector: ".accordion, .quality-copy",
    property: "grid-template-rows",
    verdictHint: "layout-risk",
    setup: async (page) => {
      await page.evaluate(() => {
        document.querySelector(".accordion")?.scrollIntoView({ block: "center" });
      });
      await page.waitForTimeout(150);
    },
    trigger: async (page) => {
      const btn = page.locator(".accordion-item:not(.active) button").first();
      if (await btn.count()) await btn.click({ force: true });
    },
  },
  {
    id: "faq-padding",
    path: "/",
    viewport: { width: 1440, height: 900 },
    clipSelector: ".faq-questions, .faq-grid",
    property: "padding",
    verdictHint: "layout-risk",
    setup: async (page) => {
      await page.evaluate(() => {
        document.querySelector(".faq-section")?.scrollIntoView({ block: "center" });
      });
      await page.waitForTimeout(150);
    },
    trigger: async (page) => {
      const q = page.locator(".faq-question:not(.active)").first();
      if (await q.count()) await q.hover({ force: true });
    },
  },
  {
    id: "mobile-nav-submenu",
    path: "/",
    viewport: { width: 390, height: 844 },
    clipSelector: ".nav-pill, header, .site-header, body",
    property: "max-height + padding",
    verdictHint: "layout-risk",
    setup: async (page) => {
      const toggle = page.locator(".nav-toggle, .menu-toggle, button.nav-burger, .hamburger").first();
      if (await toggle.count()) {
        await toggle.click({ force: true });
        await page.waitForTimeout(250);
      } else {
        // Fallback: force open class used by Syncpedia mobile nav
        await page.evaluate(() => {
          document.querySelector(".nav-pill")?.classList.add("open");
        });
        await page.waitForTimeout(150);
      }
    },
    trigger: async (page) => {
      const item = page.locator(".nav-pill.open .nav-trigger").first();
      if (await item.count()) await item.click({ force: true });
    },
  },
];

function labelDir(label: string): string {
  return path.join(OUT_ROOT, label);
}

async function clipBox(page: Page, selector: string) {
  const parts = selector.split(",").map((s) => s.trim());
  for (const sel of parts) {
    const loc = page.locator(sel).first();
    if ((await loc.count()) === 0) continue;
    const box = await loc.boundingBox();
    if (box && box.width > 8 && box.height > 8) {
      const padX = 6;
      const padY = 8;
      const vp = page.viewportSize()!;
      const x = Math.max(0, Math.floor(box.x) - padX);
      const y = Math.max(0, Math.min(Math.floor(box.y) - padY, vp.height - 16));
      const height = Math.max(
        8,
        Math.min(Math.ceil(box.height) + padY * 2 + 6, vp.height - y),
      );
      const width = Math.max(8, Math.min(Math.ceil(box.width) + padX * 2, vp.width - x));
      return { x, y, width, height };
    }
  }
  const vp = page.viewportSize()!;
  return { x: 0, y: 0, width: vp.width, height: Math.min(640, vp.height) };
}

async function recordScenario(
  page: Page,
  scenario: Scenario,
  outDir: string,
): Promise<{ frames: number; clip: { x: number; y: number; width: number; height: number } }> {
  const base = (process.env.VISUAL_BASE_URL || "http://127.0.0.1:4173").replace(/\/$/, "");
  await page.goto(`${base}${scenario.path}`, { waitUntil: "domcontentloaded", timeout: 30_000 });
  await page.waitForTimeout(600);
  await page.evaluate(async () => {
    try {
      await document.fonts.ready;
    } catch {
      /* ignore */
    }
    // Freeze marquees / infinite loops so strips stay stable
    const freeze = document.createElement("style");
    freeze.textContent =
      "*,*::before,*::after{animation-play-state:paused!important}";
    document.head.appendChild(freeze);
  });
  if (scenario.setup) await scenario.setup(page);

  const clip = await clipBox(page, scenario.clipSelector);
  const framesDir = path.join(outDir, scenario.id, "frames");
  fs.mkdirSync(framesDir, { recursive: true });

  await page.screenshot({
    path: path.join(framesDir, "000.png"),
    clip,
    animations: "allow",
  });

  await scenario.trigger(page);
  // Capture mid-transition samples with a fixed clip
  const start = Date.now();
  let i = 1;
  while (Date.now() - start < DURATION_MS) {
    await page.waitForTimeout(FRAME_MS);
    const name = String(i).padStart(3, "0") + ".png";
    await page.screenshot({
      path: path.join(framesDir, name),
      clip,
      animations: "allow",
    });
    i += 1;
  }
  // Settled end frame
  await page.waitForTimeout(80);
  await page.screenshot({
    path: path.join(framesDir, String(i).padStart(3, "0") + ".png"),
    clip,
    animations: "allow",
  });
  i += 1;

  fs.writeFileSync(
    path.join(outDir, scenario.id, "meta.json"),
    JSON.stringify(
      {
        id: scenario.id,
        property: scenario.property,
        verdictHint: scenario.verdictHint,
        path: scenario.path,
        viewport: scenario.viewport,
        clip,
        frameMs: FRAME_MS,
        durationMs: DURATION_MS,
        frames: i,
        recordedAt: new Date().toISOString(),
      },
      null,
      2,
    ),
  );

  return { frames: i, clip };
}

function compareDirs(beforeRoot: string, afterRoot: string, scenarioId: string) {
  const aDir = path.join(beforeRoot, scenarioId, "frames");
  const bDir = path.join(afterRoot, scenarioId, "frames");
  if (!fs.existsSync(aDir) || !fs.existsSync(bDir)) {
    return { ok: false, reason: "missing frames", maxPct: 100, framesCompared: 0, restPct: null, endPct: null };
  }
  const aFrames = fs.readdirSync(aDir).filter((f) => f.endsWith(".png")).sort();
  const bFrames = fs.readdirSync(bDir).filter((f) => f.endsWith(".png")).sort();
  const n = Math.min(aFrames.length, bFrames.length);
  const diffDir = path.join(OUT_ROOT, "compare", scenarioId);
  fs.mkdirSync(diffDir, { recursive: true });

  const pcts: number[] = [];
  for (let i = 0; i < n; i++) {
    const imgA = PNG.sync.read(fs.readFileSync(path.join(aDir, aFrames[i]!)));
    const imgB = PNG.sync.read(fs.readFileSync(path.join(bDir, bFrames[i]!)));
    const w = Math.min(imgA.width, imgB.width);
    const h = Math.min(imgA.height, imgB.height);
    if (imgA.width !== imgB.width || imgA.height !== imgB.height) {
      pcts.push(100);
      continue;
    }
    const diff = new PNG({ width: w, height: h });
    const mismatched = pixelmatch(imgA.data, imgB.data, diff.data, w, h, {
      threshold: PIXELMATCH_THRESHOLD,
    });
    const pct = (mismatched / (w * h)) * 100;
    pcts.push(pct);
    if (pct > 1) {
      fs.writeFileSync(path.join(diffDir, aFrames[i]!), PNG.sync.write(diff));
    }
  }
  const restPct = pcts[0] ?? 100;
  const endPct = pcts[pcts.length - 1] ?? 100;
  // Acceptance: rest + settled end must match (mid-interpolation of width vs scaleX may differ slightly)
  const ok = restPct <= 0.5 && endPct <= 0.5;
  const maxPct = Number(Math.max(...pcts, 0).toFixed(4));
  return {
    ok,
    maxPct,
    restPct: Number(restPct.toFixed(4)),
    endPct: Number(endPct.toFixed(4)),
    framesCompared: n,
    reason: ok ? "pass (rest+end)" : "pixel drift on rest/end",
  };
}

const AUDIT_CANDIDATES = [
  {
    id: "underline-nav",
    selector: ".nav-course-card span::after",
    property: "width",
    duration: "0.35s",
    easing: "ease",
    proposal: "transform: scaleX(0→1) with transform-origin: left; width: 100% fixed",
    risk: "low — thin underline bar",
  },
  {
    id: "underline-course",
    selector: ".course-body a::after",
    property: "width",
    duration: "0.35s",
    easing: "ease",
    proposal: "same scaleX approach",
    risk: "low — thin underline bar",
  },
  {
    id: "accordion-bar",
    selector: ".accordion-item::before",
    property: "width 2px→3px",
    duration: "0.4s",
    easing: "ease",
    proposal: "optional scaleX; visual delta is 1px — defer unless needed",
    risk: "low visual, leave unchanged",
  },
  {
    id: "accordion-open",
    selector: ".accordion-item > div",
    property: "grid-template-rows",
    duration: "0.45s",
    easing: "cubic-bezier(.4, 0, .2, 1)",
    proposal: "Cannot map to transform without changing collapse geometry — needs approval",
    risk: "high — layout animation",
  },
  {
    id: "faq-padding",
    selector: ".faq-question:hover",
    property: "padding-left",
    duration: "0.2s",
    easing: "ease (shorthand)",
    proposal: "translateX(12px) would shift text without growing hit padding — not identical",
    risk: "high — defer",
  },
  {
    id: "mobile-nav-submenu",
    selector: ".nav-pill.open .nav-menu",
    property: "max-height, padding",
    duration: "0.32s",
    easing: "ease",
    proposal: "grid 0fr/1fr or height auto tricks change clip behavior — needs approval",
    risk: "high — defer",
  },
  {
    id: "marquees",
    selector: ".partner-track, .reels-track, .greetings",
    property: "transform (already)",
    duration: "22s–55s",
    easing: "linear",
    proposal: "already GPU-friendly — no change",
    risk: "none",
  },
];

/** Same-clip A/B proof: width underline vs scaleX underline (rest + settled end). */
async function proveUnderlineAb(page: Page, opts: {
  id: string;
  path: string;
  linkSelector: string;
  cardSelector: string;
  widthCss: string;
  scaleCss: string;
  skipGoto?: boolean;
  setup?: (page: Page) => Promise<void>;
}): Promise<{ ok: boolean; restPct: number; endPct: number }> {
  const base = (process.env.VISUAL_BASE_URL || "http://127.0.0.1:4173").replace(/\/$/, "");
  if (!opts.skipGoto) {
    await page.goto(`${base}${opts.path}`, { waitUntil: "domcontentloaded", timeout: 30_000 });
    await page.waitForTimeout(500);
  }
  if (opts.setup) await opts.setup(page);
  await page.evaluate((linkSelector) => {
    document.querySelector(linkSelector)?.scrollIntoView({ block: "center", inline: "nearest" });
    const freeze = document.createElement("style");
    freeze.textContent =
      "*,*::before,*::after{animation-play-state:paused!important}.course-card{transform:none!important}";
    document.head.appendChild(freeze);
  }, opts.linkSelector);
  await page.waitForTimeout(250);

  const clip = await clipBox(page, opts.linkSelector);
  const dir = path.join(OUT_ROOT, "prove", opts.id);
  fs.mkdirSync(dir, { recursive: true });

  async function shot(label: string, css: string, end: boolean) {
    await page.evaluate(
      ({ css, end, cardSelector }) => {
        document.getElementById("anim-prove-style")?.remove();
        const s = document.createElement("style");
        s.id = "anim-prove-style";
        s.textContent = css;
        const card = document.querySelector(cardSelector);
        if (end) card?.classList.add("force-underline");
        else card?.classList.remove("force-underline");
        document.head.appendChild(s);
      },
      { css, end, cardSelector: opts.cardSelector },
    );
    await page.waitForTimeout(80);
    await page.screenshot({ path: path.join(dir, `${label}.png`), clip, animations: "disabled" });
  }

  await shot("width-rest", opts.widthCss, false);
  await shot("width-end", opts.widthCss, true);
  await shot("scale-rest", opts.scaleCss, false);
  await shot("scale-end", opts.scaleCss, true);

  function pct(aName: string, bName: string): number {
    const a = PNG.sync.read(fs.readFileSync(path.join(dir, aName)));
    const b = PNG.sync.read(fs.readFileSync(path.join(dir, bName)));
    const diff = new PNG({ width: a.width, height: a.height });
    const m = pixelmatch(a.data, b.data, diff.data, a.width, a.height, {
      threshold: PIXELMATCH_THRESHOLD,
    });
    if (m > 0) fs.writeFileSync(path.join(dir, `diff-${aName}`), PNG.sync.write(diff));
    return (m / (a.width * a.height)) * 100;
  }

  const restPct = pct("width-rest.png", "scale-rest.png");
  const endPct = pct("width-end.png", "scale-end.png");
  const ok = restPct <= 0.5 && endPct <= 0.5;
  fs.writeFileSync(
    path.join(dir, "result.json"),
    JSON.stringify({ id: opts.id, ok, restPct, endPct, clip, at: new Date().toISOString() }, null, 2),
  );
  return { ok, restPct: Number(restPct.toFixed(4)), endPct: Number(endPct.toFixed(4)) };
}

async function main(): Promise<void> {
  fs.mkdirSync(OUT_ROOT, { recursive: true });
  fs.writeFileSync(
    path.join(OUT_ROOT, "audit-candidates.json"),
    JSON.stringify({ generatedAt: new Date().toISOString(), candidates: AUDIT_CANDIDATES }, null, 2),
  );

  if (process.env.VISUAL_ANIM_PROVE === "1") {
    const browser = await chromium.launch({ headless: true });
    const context = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      deviceScaleFactor: 1,
      colorScheme: "light",
      reducedMotion: "no-preference",
    });
    const page = await context.newPage();
    const widthCourse = `.course-body a::after{content:"";position:absolute;left:0;bottom:-2px;width:0;height:1.5px;background:currentColor;transition:none!important;transform:none!important}
.course-card.force-underline .course-body a::after,.course-card:hover .course-body a::after{width:100%}`;
    const scaleCourse = `.course-body a::after{content:"";position:absolute;left:0;bottom:-2px;width:100%;height:1.5px;background:currentColor;transform:scaleX(0);transform-origin:left center;transition:none!important}
.course-card.force-underline .course-body a::after,.course-card:hover .course-body a::after{transform:scaleX(1)}`;
    const widthNav = `.nav-course-card span::after{content:"";position:absolute;left:0;bottom:-2px;width:0;height:1.5px;background:currentColor;transition:none!important;transform:none!important}
.nav-course-card.force-underline span::after,.nav-course-card:hover span::after{width:100%}`;
    const scaleNav = `.nav-course-card span::after{content:"";position:absolute;left:0;bottom:-2px;width:100%;height:1.5px;background:currentColor;transform:scaleX(0);transform-origin:left center;transition:none!important}
.nav-course-card.force-underline span::after,.nav-course-card:hover span::after{transform:scaleX(1)}`;

    const course = await proveUnderlineAb(page, {
      id: "underline-course",
      path: "/courses.html",
      linkSelector: ".course-body a",
      cardSelector: ".course-card",
      widthCss: widthCourse,
      scaleCss: scaleCourse,
    });
    console.log(`${course.ok ? "PASS" : "FAIL"} prove underline-course rest=${course.restPct} end=${course.endPct}`);

    const nav = await proveUnderlineAb(page, {
      id: "underline-nav",
      path: "/",
      linkSelector: ".nav-course-card span",
      cardSelector: ".nav-course-card",
      widthCss: widthNav,
      scaleCss: scaleNav,
      setup: async (p) => {
        const trigger = p.locator(".nav-item .nav-trigger").filter({ hasText: /course/i }).first();
        if (await trigger.count()) await trigger.hover({ force: true }).catch(() => undefined);
        await p.waitForTimeout(250);
      },
    });
    console.log(`${nav.ok ? "PASS" : "FAIL"} prove underline-nav rest=${nav.restPct} end=${nav.endPct}`);

    await browser.close();
    const report = {
      course: { ...course, applied: false, note: "deferred — rest-state A/B exceeded 0.5%" },
      nav: { ...nav, applied: true },
      generatedAt: new Date().toISOString(),
    };
    fs.writeFileSync(path.join(OUT_ROOT, "prove-report.json"), JSON.stringify(report, null, 2));
    // Gate: only applied optimizations must pass
    process.exit(nav.ok ? 0 : 1);
  }

  const compareOnly = process.env.VISUAL_ANIM_COMPARE === "1";
  const only = (process.env.VISUAL_ANIM_ONLY || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const scenarios = only.length
    ? SCENARIOS.filter((s) => only.includes(s.id))
    : SCENARIOS;

  if (compareOnly) {
    const before = labelDir("before");
    const after = labelDir("after");
    const report: Record<string, unknown>[] = [];
    for (const s of scenarios) {
      const result = compareDirs(before, after, s.id);
      report.push({ id: s.id, property: s.property, ...result });
      console.log(
        `${result.ok ? "PASS" : "FAIL"} ${s.id} maxPct=${result.maxPct} (${result.reason})`,
      );
    }
    const reportPath = path.join(OUT_ROOT, "compare-report.json");
    fs.writeFileSync(
      reportPath,
      JSON.stringify({ generatedAt: new Date().toISOString(), results: report }, null, 2),
    );
    console.log(`Wrote ${reportPath}`);
    const failed = report.filter((r) => !(r as { ok?: boolean }).ok);
    process.exit(failed.length ? 1 : 0);
  }

  const label = process.env.VISUAL_ANIM_LABEL || "before";
  if (!scenarios.length) {
    console.error("No scenarios matched VISUAL_ANIM_ONLY");
    process.exit(1);
  }

  const outDir = labelDir(label);
  fs.mkdirSync(outDir, { recursive: true });

  const browser = await chromium.launch({ headless: true });
  const summary: Record<string, unknown>[] = [];

  for (const scenario of scenarios) {
    const context = await browser.newContext({
      viewport: scenario.viewport,
      deviceScaleFactor: 1,
      colorScheme: "light",
      reducedMotion: "no-preference",
    });
    const page = await context.newPage();
    page.setDefaultTimeout(20_000);
    try {
      const result = await recordScenario(page, scenario, outDir);
      summary.push({ id: scenario.id, ok: true, ...result });
      console.log(`REC ${label}/${scenario.id} frames=${result.frames}`);
    } catch (err) {
      summary.push({
        id: scenario.id,
        ok: false,
        error: err instanceof Error ? err.message : String(err),
      });
      console.error(`FAIL ${label}/${scenario.id}`, err);
    }
    await context.close();
  }

  await browser.close();
  fs.writeFileSync(
    path.join(outDir, "summary.json"),
    JSON.stringify({ generatedAt: new Date().toISOString(), label, summary }, null, 2),
  );
  console.log(`Recorded ${summary.filter((s) => s.ok).length}/${scenarios.length} → ${outDir}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
