import { defineConfig, devices } from "@playwright/test";

/**
 * Visual regression harness settings — must match design-baseline.md capture method:
 * Chromium, DSF 1, light color scheme, fonts awaited, animations paused, full-page screenshots.
 */
export default defineConfig({
  testDir: "tests/visual",
  testMatch: "**/*.test.ts",
  fullyParallel: false,
  workers: 1,
  timeout: 120_000,
  expect: {
    timeout: 15_000,
  },
  reporter: [["list"], ["json", { outputFile: "artifacts/design-diffs/last-test-report.json" }]],
  use: {
    ...devices["Desktop Chrome"],
    browserName: "chromium",
    colorScheme: "light",
    deviceScaleFactor: 1,
    locale: "en-US",
    timezoneId: "Asia/Kolkata",
    screenshot: "off",
    video: "off",
    trace: "off",
  },
  projects: [
    {
      name: "visual",
      use: {
        browserName: "chromium",
        channel: undefined,
        contextOptions: {
          reducedMotion: "no-preference",
        },
      },
    },
  ],
});
