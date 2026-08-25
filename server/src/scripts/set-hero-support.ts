import * as cs from "../repositories/cybersync-store.js";

async function main() {
  const content = cs.adminUpdateSiteContent(
    {
      heroLead: "Hands-on Cybersecurity & Ethical Hacking — labs, team capstone, internship for top teams.",
      heroSupportExtra:
        "1–3 · 100% scholarship · 4–6 · scholarship every cohort · new cohort every month · free 1:1 demo",
    },
    "admin-script",
  );
  console.log(
    JSON.stringify({
      heroLead: content.heroLead,
      heroSupportExtra: content.heroSupportExtra,
    }),
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
