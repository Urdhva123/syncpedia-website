import * as cs from "../repositories/cybersync-store.js";

async function main() {
  const content = cs.adminUpdateSiteContent(
    {
      heroTitleLine1: "100% Scholarship",
      heroTitleEm: "be in top 3",
    },
    "admin-script",
  );
  console.log(JSON.stringify({ heroTitleLine1: content.heroTitleLine1, heroTitleEm: content.heroTitleEm }));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
