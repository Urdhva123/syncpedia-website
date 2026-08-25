import { adminUpdateSiteContent } from "../repositories/cybersync-store.js";

const heroSupportExtra = [
  "1–3 · 100% scholarship every cohort",
  "4–6 · scholarship every cohort",
].join("\n");

const heroTrainingNote =
  "After selection, you join 3.5 months of training. In that training we divide people into a few teams of 2–3. Each team gets tasks, projects, and real-time scenario teaching.";

const next = adminUpdateSiteContent({ heroSupportExtra, heroTrainingNote }, "script:set-hero-training-note");
console.log(JSON.stringify({ heroSupportExtra: next.heroSupportExtra, heroTrainingNote: next.heroTrainingNote }, null, 2));
