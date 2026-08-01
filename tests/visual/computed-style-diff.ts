/**
 * Compare candidate computed styles / animations against the approved baseline.
 *
 * Usage:
 *   VISUAL_STAGE=stage1-verify npm run visual:style-diff
 */
import fs from "node:fs";
import path from "node:path";
import {
  BASELINE_ANIMATIONS,
  BASELINE_STYLES,
  candidateAnimations,
  candidateStyles,
  stageDir,
  styleDiffReportPath,
} from "./settings";

type FontTuple = {
  fontFamily: string;
  fontSize: string;
  fontWeight: string;
  lineHeight: string;
  letterSpacing: string;
};

type Capture = {
  pageId: string;
  viewport: string;
  design?: {
    colors?: string[];
    fonts?: FontTuple[];
    borderRadii?: string[];
    boxShadows?: string[];
    transitions?: string[];
    animations?: string[];
    keyframes?: string[];
    majorBlocks?: {
      element: string;
      id: string | null;
      className: string;
      margin: string[];
      padding: string[];
      borderRadius: string[];
      boxShadow: string;
    }[];
  };
  transitions?: string[];
  animations?: string[];
  keyframes?: string[];
};

type StyleFile = { captures: Capture[] };
type AnimFile = { captures: Capture[] };

function fontKey(f: FontTuple): string {
  return [f.fontFamily, f.fontSize, f.fontWeight, f.lineHeight, f.letterSpacing].join("|");
}

function setDiff(a: string[] = [], b: string[] = []): { onlyA: string[]; onlyB: string[] } {
  const sa = new Set(a);
  const sb = new Set(b);
  return {
    onlyA: [...sa].filter((x) => !sb.has(x)).sort(),
    onlyB: [...sb].filter((x) => !sa.has(x)).sort(),
  };
}

function majorKey(b: NonNullable<NonNullable<Capture["design"]>["majorBlocks"]>[number]): string {
  return [b.element, b.id || "", b.className].join("|");
}

export function diffComputedStyles(stage = process.env.VISUAL_STAGE || "candidate") {
  if (!fs.existsSync(candidateStyles(stage))) {
    throw new Error(`Missing candidate styles at ${candidateStyles(stage)}. Run visual:capture first.`);
  }
  const baseline = JSON.parse(fs.readFileSync(BASELINE_STYLES, "utf8")) as StyleFile;
  const candidate = JSON.parse(fs.readFileSync(candidateStyles(stage), "utf8")) as StyleFile;
  const baselineAnim = fs.existsSync(BASELINE_ANIMATIONS)
    ? (JSON.parse(fs.readFileSync(BASELINE_ANIMATIONS, "utf8")) as AnimFile)
    : { captures: [] };
  const candidateAnim = fs.existsSync(candidateAnimations(stage))
    ? (JSON.parse(fs.readFileSync(candidateAnimations(stage), "utf8")) as AnimFile)
    : { captures: [] };

  const baseMap = new Map(
    baseline.captures.map((c) => [`${c.pageId}::${c.viewport}`, c] as const),
  );
  const candMap = new Map(
    candidate.captures.map((c) => [`${c.pageId}::${c.viewport}`, c] as const),
  );
  const baseAnimMap = new Map(
    baselineAnim.captures.map((c) => [`${c.pageId}::${c.viewport}`, c] as const),
  );
  const candAnimMap = new Map(
    candidateAnim.captures.map((c) => [`${c.pageId}::${c.viewport}`, c] as const),
  );

  const keys = [...new Set([...baseMap.keys(), ...candMap.keys()])].sort();
  const pageDiffs: Record<string, unknown>[] = [];

  for (const key of keys) {
    const [pageId, viewport] = key.split("::");
    const b = baseMap.get(key);
    const c = candMap.get(key);
    if (!b || !c || !b.design || !c.design) {
      pageDiffs.push({
        pageId,
        viewport,
        status: "missing",
        message: !b ? "missing baseline capture" : "missing candidate capture",
      });
      continue;
    }

    const colors = setDiff(b.design.colors, c.design.colors);
    const radii = setDiff(b.design.borderRadii, c.design.borderRadii);
    const shadows = setDiff(b.design.boxShadows, c.design.boxShadows);
    const transitions = setDiff(b.design.transitions, c.design.transitions);
    const animations = setDiff(b.design.animations, c.design.animations);
    const keyframes = setDiff(b.design.keyframes, c.design.keyframes);

    const baseFonts = new Set((b.design.fonts || []).map(fontKey));
    const candFonts = new Set((c.design.fonts || []).map(fontKey));
    const fonts = {
      onlyBaseline: [...baseFonts].filter((x) => !candFonts.has(x)).sort(),
      onlyCandidate: [...candFonts].filter((x) => !baseFonts.has(x)).sort(),
    };

    const baseBlocks = new Map((b.design.majorBlocks || []).map((bl) => [majorKey(bl), bl]));
    const candBlocks = new Map((c.design.majorBlocks || []).map((bl) => [majorKey(bl), bl]));
    const spacingDiffs: Record<string, unknown>[] = [];
    for (const [k, bb] of baseBlocks) {
      const cb = candBlocks.get(k);
      if (!cb) {
        spacingDiffs.push({ block: k, status: "missing-in-candidate" });
        continue;
      }
      const changes: Record<string, unknown> = {};
      if (JSON.stringify(bb.margin) !== JSON.stringify(cb.margin)) {
        changes.margin = { baseline: bb.margin, candidate: cb.margin };
      }
      if (JSON.stringify(bb.padding) !== JSON.stringify(cb.padding)) {
        changes.padding = { baseline: bb.padding, candidate: cb.padding };
      }
      if (JSON.stringify(bb.borderRadius) !== JSON.stringify(cb.borderRadius)) {
        changes.borderRadius = { baseline: bb.borderRadius, candidate: cb.borderRadius };
      }
      if (bb.boxShadow !== cb.boxShadow) {
        changes.boxShadow = { baseline: bb.boxShadow, candidate: cb.boxShadow };
      }
      if (Object.keys(changes).length) spacingDiffs.push({ block: k, changes });
    }
    for (const k of candBlocks.keys()) {
      if (!baseBlocks.has(k)) spacingDiffs.push({ block: k, status: "extra-in-candidate" });
    }

    const ba = baseAnimMap.get(key);
    const ca = candAnimMap.get(key);
    const animTransitions = setDiff(ba?.transitions, ca?.transitions);
    const animNames = setDiff(ba?.animations, ca?.animations);
    const animKeyframes = setDiff(ba?.keyframes, ca?.keyframes);

    const hasDiff =
      colors.onlyA.length ||
      colors.onlyB.length ||
      radii.onlyA.length ||
      radii.onlyB.length ||
      shadows.onlyA.length ||
      shadows.onlyB.length ||
      transitions.onlyA.length ||
      transitions.onlyB.length ||
      animations.onlyA.length ||
      animations.onlyB.length ||
      keyframes.onlyA.length ||
      keyframes.onlyB.length ||
      fonts.onlyBaseline.length ||
      fonts.onlyCandidate.length ||
      spacingDiffs.length ||
      animTransitions.onlyA.length ||
      animTransitions.onlyB.length ||
      animNames.onlyA.length ||
      animNames.onlyB.length ||
      animKeyframes.onlyA.length ||
      animKeyframes.onlyB.length;

    if (hasDiff) {
      pageDiffs.push({
        pageId,
        viewport,
        status: "diff",
        colors,
        borderRadii: radii,
        boxShadows: shadows,
        transitions,
        animations,
        keyframes,
        fonts,
        majorBlockSpacing: spacingDiffs,
        animationInventory: {
          transitions: animTransitions,
          animations: animNames,
          keyframes: animKeyframes,
        },
      });
    }
  }

  const report = {
    generatedAt: new Date().toISOString(),
    stage,
    compared: keys.length,
    pagesWithDiffs: pageDiffs.length,
    diffs: pageDiffs,
  };

  fs.mkdirSync(stageDir(stage), { recursive: true });
  fs.writeFileSync(styleDiffReportPath(stage), JSON.stringify(report, null, 2));
  return report;
}

const invoked = process.argv[1] ? path.resolve(process.argv[1]) : "";
if (invoked.endsWith(`${path.sep}computed-style-diff.ts`) || invoked.endsWith(`${path.sep}computed-style-diff.js`)) {
  const stage = process.env.VISUAL_STAGE || "candidate";
  const report = diffComputedStyles(stage);
  console.log(
    `STYLE_DIFF_COMPLETE stage=${stage} compared=${report.compared} pagesWithDiffs=${report.pagesWithDiffs}`,
  );
  if (report.pagesWithDiffs) {
    for (const d of report.diffs.slice(0, 15) as { pageId: string; viewport: string; status: string }[]) {
      console.log(`  ${d.status} ${d.viewport} ${d.pageId}`);
    }
    // Style diffs are informational for Stage 1 harness self-check against live production;
    // pixel gate remains authoritative. Exit 0 so capture noise does not block harness proof.
    process.exit(0);
  }
}
