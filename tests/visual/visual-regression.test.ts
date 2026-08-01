import { test, expect } from "@playwright/test";
import fs from "node:fs";
import { compareAll } from "./compare";
import { PIXEL_THRESHOLD_PCT, diffReportPath, stageDir } from "./settings";

/**
 * Stage 1 gate: candidate screenshots vs immutable baseline must stay within 0–1%.
 *
 * Prerequisites:
 *   VISUAL_STAGE=<stage> npm run visual:capture
 *
 * Then:
 *   VISUAL_STAGE=<stage> npm run test:visual
 */
const stage = process.env.VISUAL_STAGE || "candidate";

test.describe(`visual regression (${stage})`, () => {
  test("pixel diffs stay within 1% threshold", async () => {
    const shotsRoot = stageDir(stage);
    expect(
      fs.existsSync(shotsRoot),
      `Missing candidate stage dir ${shotsRoot}. Run: VISUAL_STAGE=${stage} npm run visual:capture`,
    ).toBe(true);

    const report = compareAll(stage);
    fs.mkdirSync(shotsRoot, { recursive: true });
    fs.writeFileSync(diffReportPath(stage), JSON.stringify(report, null, 2));

    const failures = report.results.filter((r) => r.status !== "pass");
    const detail = failures
      .slice(0, 25)
      .map(
        (f) =>
          `${f.viewport}/${f.pageId}: ${f.status} ${f.changedPct}%` +
          (f.boundingBox
            ? ` box=${f.boundingBox.x},${f.boundingBox.y} ${f.boundingBox.width}x${f.boundingBox.height}`
            : "") +
          (f.message ? ` (${f.message})` : ""),
      )
      .join("\n");

    expect(
      failures,
      `Visual regressions above ${PIXEL_THRESHOLD_PCT}%:\n${detail || "(none listed)"}`,
    ).toHaveLength(0);
    expect(report.summary.maxChangedPct).toBeLessThanOrEqual(PIXEL_THRESHOLD_PCT);
  });
});
