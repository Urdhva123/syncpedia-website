import path from "node:path";

export const ROOT = process.cwd();

export const VIEWPORTS = [
  { name: "mobile" as const, width: 390, height: 844 },
  { name: "tablet" as const, width: 768, height: 1024 },
  { name: "desktop" as const, width: 1440, height: 1000 },
];

export type ViewportName = (typeof VIEWPORTS)[number]["name"];

/** Max changed-pixel percentage allowed (anti-aliasing / rendering noise only). */
export const PIXEL_THRESHOLD_PCT = 1;

/** pixelmatch per-pixel color distance threshold (0–1). */
export const PIXELMATCH_THRESHOLD = 0.1;

export const BASELINE_DIR = path.join(ROOT, "artifacts", "design-baseline");
export const BASELINE_SHOTS = process.env.VISUAL_BASELINE_DIR
  ? path.resolve(ROOT, process.env.VISUAL_BASELINE_DIR)
  : path.join(BASELINE_DIR, "screenshots");
export const BASELINE_STYLES = path.join(BASELINE_DIR, "computed-styles.json");
export const BASELINE_ANIMATIONS = path.join(BASELINE_DIR, "animations.json");
export const PAGE_INVENTORY = path.join(BASELINE_DIR, "page-inventory.json");

/** Optional page-id / file substring filter (same as capture). */
export function pageFilter(): string | undefined {
  return process.env.VISUAL_ONLY || undefined;
}

export function stageDir(stage = process.env.VISUAL_STAGE || "candidate"): string {
  return path.join(ROOT, "artifacts", "design-diffs", stage);
}

export function candidateShots(stage?: string): string {
  return path.join(stageDir(stage), "screenshots");
}

export function candidateStyles(stage?: string): string {
  return path.join(stageDir(stage), "computed-styles.json");
}

export function candidateAnimations(stage?: string): string {
  return path.join(stageDir(stage), "animations.json");
}

export function diffReportPath(stage?: string): string {
  return path.join(stageDir(stage), "diff-report.json");
}

export function styleDiffReportPath(stage?: string): string {
  return path.join(stageDir(stage), "style-diff-report.json");
}
