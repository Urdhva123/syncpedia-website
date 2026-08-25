import * as cs from "../repositories/cybersync-store.js";

async function main() {
  const content = cs.adminUpdateSiteContent(
    {
      heroSupportExtra: [
        "1–3 · 100% scholarship",
        "4–6 · scholarship every cohort",
        "* After 3.5 months",
        "* 2 teams of 2–3 people",
        "Free 1:1 demo",
      ].join("\n"),
    },
    "admin-script",
  );
  console.log(content.heroSupportExtra);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
