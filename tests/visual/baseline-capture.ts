import { spawnSync } from "node:child_process";
import path from "node:path";

if (process.env.CONFIRM_BASELINE_OVERWRITE !== "1") {
  console.error(
    "Refusing to overwrite artifacts/design-baseline.\n" +
      "Set CONFIRM_BASELINE_OVERWRITE=1 if you intentionally need a new approved baseline.",
  );
  process.exit(1);
}

const capture = path.join(__dirname, "capture.ts");
const tsxBin = path.join(__dirname, "../../node_modules/.bin/tsx");
const result = spawnSync(tsxBin, [capture], {
  stdio: "inherit",
  env: {
    ...process.env,
    VISUAL_STAGE: "baseline-overwrite",
  },
});
process.exit(result.status ?? 1);
