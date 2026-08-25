import * as cs from "../repositories/cybersync-store.js";

async function main() {
  const content = cs.adminUpdateSiteContent(
    {
      heroSupportExtra:
        "1–3 · 100% scholarship · 4–6 · scholarship every cohort · after 3.5 months · 2 teams of 2–3 people · free 1:1 demo",
    },
    "admin-script",
  );
  console.log(content.heroSupportExtra);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
