import { adminUpdateSiteContent } from "../repositories/cybersync-store.js";

const heroSupportExtra = [
  ":: Monthly entrance exam for Telangana & Andhra Pradesh colleges",
  ":: Ranks update live on the CyberSync leaderboard this month",
  "1–3 · 100% scholarship every cohort",
  ":: Full scholarship for the 14-week professional CyberSync program",
  ":: Priority for team projects, mentors, and internship shortlist",
  "4–6 · scholarship every cohort",
  ":: Scholarship support refreshed with every monthly exam",
  ":: Same labs, mentors, and real-time scenario training as top ranks",
].join("\n");

const next = adminUpdateSiteContent({ heroSupportExtra }, "script:hero-point-details");
console.log(next.heroSupportExtra);
