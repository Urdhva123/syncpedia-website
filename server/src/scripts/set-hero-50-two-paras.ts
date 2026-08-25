import { adminUpdateSiteContent } from "../repositories/cybersync-store.js";

const heroSupportExtra = [
  ":: Monthly entrance exam for Telangana & Andhra Pradesh colleges",
  ":: Ranks update live on the CyberSync leaderboard this month",
  "1–3 · 100% scholarship every cohort",
  ":: Full scholarship for the 14-week professional CyberSync program",
  ":: Priority for team projects, mentors, and internship shortlist",
  "4–6 · 50% scholarship every cohort",
  ":: Scholarship support refreshed with every monthly exam",
  ":: Same labs, mentors, and real-time scenario training as top ranks",
].join("\n");

const heroTrainingNote = [
  "After selection, you join 3.5 months of training.",
  "In that training we divide people into a few teams of 2–3. Each team gets tasks, projects, and real-time scenario teaching.",
].join("\n\n");

const next = adminUpdateSiteContent({ heroSupportExtra, heroTrainingNote }, "script:hero-50-two-paras");
console.log(JSON.stringify({ heroSupportExtra: next.heroSupportExtra, heroTrainingNote: next.heroTrainingNote }, null, 2));
