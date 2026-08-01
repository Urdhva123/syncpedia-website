/**
 * Pixel-diff candidate screenshots against the immutable Stage 0 baseline.
 *
 * Usage:
 *   VISUAL_STAGE=stage1-verify npm run visual:diff
 */
import fs from "node:fs";
import path from "node:path";
import { PNG } from "pngjs";
import pixelmatch from "pixelmatch";
import { PAGES } from "./pages";
import {
  BASELINE_SHOTS,
  PIXELMATCH_THRESHOLD,
  PIXEL_THRESHOLD_PCT,
  VIEWPORTS,
  candidateShots,
  diffReportPath,
  stageDir,
} from "./settings";

export type DiffResult = {
  pageId: string;
  viewport: string;
  baseline: string;
  candidate: string;
  diffImage: string | null;
  width: number;
  height: number;
  totalPixels: number;
  changedPixels: number;
  changedPct: number;
  boundingBox: { x: number; y: number; width: number; height: number } | null;
  status: "pass" | "fail" | "missing-baseline" | "missing-candidate" | "size-mismatch";
  message?: string;
};

function loadPng(filePath: string): PNG {
  return PNG.sync.read(fs.readFileSync(filePath));
}

function boundingBox(
  diff: Buffer,
  width: number,
  height: number,
): { x: number; y: number; width: number; height: number } | null {
  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      if (diff[i] || diff[i + 1] || diff[i + 2] || diff[i + 3]) {
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < 0) return null;
  return { x: minX, y: minY, width: maxX - minX + 1, height: maxY - minY + 1 };
}

export function compareScreenshot(
  pageId: string,
  viewport: string,
  stage = process.env.VISUAL_STAGE || "candidate",
): DiffResult {
  const baseline = path.join(BASELINE_SHOTS, viewport, `${pageId}.png`);
  const candidate = path.join(candidateShots(stage), viewport, `${pageId}.png`);
  const diffDir = path.join(stageDir(stage), "diffs", viewport);
  const diffImage = path.join(diffDir, `${pageId}.png`);

  if (!fs.existsSync(baseline)) {
    return {
      pageId,
      viewport,
      baseline,
      candidate,
      diffImage: null,
      width: 0,
      height: 0,
      totalPixels: 0,
      changedPixels: 0,
      changedPct: 100,
      boundingBox: null,
      status: "missing-baseline",
      message: "Baseline screenshot missing",
    };
  }
  if (!fs.existsSync(candidate)) {
    return {
      pageId,
      viewport,
      baseline,
      candidate,
      diffImage: null,
      width: 0,
      height: 0,
      totalPixels: 0,
      changedPixels: 0,
      changedPct: 100,
      boundingBox: null,
      status: "missing-candidate",
      message: "Candidate screenshot missing",
    };
  }

  const img1 = loadPng(baseline);
  const img2 = loadPng(candidate);
  if (img1.width !== img2.width || img1.height !== img2.height) {
    return {
      pageId,
      viewport,
      baseline,
      candidate,
      diffImage: null,
      width: img1.width,
      height: img1.height,
      totalPixels: img1.width * img1.height,
      changedPixels: img1.width * img1.height,
      changedPct: 100,
      boundingBox: null,
      status: "size-mismatch",
      message: `Size mismatch baseline=${img1.width}x${img1.height} candidate=${img2.width}x${img2.height}`,
    };
  }

  const { width, height } = img1;
  const diff = new PNG({ width, height });
  const changedPixels = pixelmatch(img1.data, img2.data, diff.data, width, height, {
    threshold: PIXELMATCH_THRESHOLD,
    includeAA: true,
  });
  const totalPixels = width * height;
  const changedPct = (changedPixels / totalPixels) * 100;
  const box = boundingBox(diff.data as Buffer, width, height);

  fs.mkdirSync(diffDir, { recursive: true });
  fs.writeFileSync(diffImage, PNG.sync.write(diff));

  const status: DiffResult["status"] =
    changedPct <= PIXEL_THRESHOLD_PCT ? "pass" : "fail";

  return {
    pageId,
    viewport,
    baseline,
    candidate,
    diffImage,
    width,
    height,
    totalPixels,
    changedPixels,
    changedPct: Number(changedPct.toFixed(4)),
    boundingBox: box,
    status,
    message:
      status === "fail"
        ? `Changed ${changedPct.toFixed(4)}% exceeds ${PIXEL_THRESHOLD_PCT}% threshold`
        : undefined,
  };
}

export function compareAll(stage = process.env.VISUAL_STAGE || "candidate"): {
  stage: string;
  thresholdPct: number;
  results: DiffResult[];
  summary: {
    total: number;
    pass: number;
    fail: number;
    missing: number;
    sizeMismatch: number;
    maxChangedPct: number;
  };
} {
  const only = process.env.VISUAL_ONLY || undefined;
  const pages = only
    ? PAGES.filter((p) => p.id === only || p.file.includes(only))
    : PAGES;
  const results: DiffResult[] = [];
  for (const page of pages) {
    for (const vp of VIEWPORTS) {
      results.push(compareScreenshot(page.id, vp.name, stage));
    }
  }
  const summary = {
    total: results.length,
    pass: results.filter((r) => r.status === "pass").length,
    fail: results.filter((r) => r.status === "fail").length,
    missing: results.filter(
      (r) => r.status === "missing-baseline" || r.status === "missing-candidate",
    ).length,
    sizeMismatch: results.filter((r) => r.status === "size-mismatch").length,
    maxChangedPct: results.reduce((m, r) => Math.max(m, r.changedPct), 0),
  };
  return { stage, thresholdPct: PIXEL_THRESHOLD_PCT, results, summary };
}

const invoked = process.argv[1] ? path.resolve(process.argv[1]) : "";
const isMain =
  invoked.endsWith(`${path.sep}compare.ts`) || invoked.endsWith(`${path.sep}compare.js`);

if (isMain) {
  const stage = process.env.VISUAL_STAGE || "candidate";
  const report = compareAll(stage);
  fs.mkdirSync(stageDir(stage), { recursive: true });
  fs.writeFileSync(diffReportPath(stage), JSON.stringify(report, null, 2));
  const failed = report.results.filter((r) => r.status !== "pass");
  console.log(
    `DIFF_COMPLETE stage=${stage} pass=${report.summary.pass}/${report.summary.total} maxChangedPct=${report.summary.maxChangedPct.toFixed(4)}`,
  );
  for (const f of failed.slice(0, 20)) {
    console.log(
      `  ${f.status} ${f.viewport} ${f.pageId} pct=${f.changedPct} ${f.message || ""}`.trim(),
    );
  }
  if (failed.length) process.exit(1);
}
