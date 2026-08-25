import * as cs from "../repositories/cybersync-store.js";

async function main() {
  const current = cs.getPublicSiteContent();
  const lines = String(current.heroSupportExtra || "")
    .split("\n")
    .map((x) => x.trim())
    .filter(Boolean)
    .map((line) =>
      line.replace(/^1–3 · 100% scholarship$/i, "1–3 · 100% scholarship every cohort").replace(
        /^1-3 · 100% scholarship$/i,
        "1–3 · 100% scholarship every cohort",
      ),
    );
  if (!lines.some((l) => /1–3|1-3/.test(l))) {
    lines.unshift("1–3 · 100% scholarship every cohort");
  }
  const content = cs.adminUpdateSiteContent({ heroSupportExtra: lines.join("\n") }, "admin-script");
  console.log(content.heroSupportExtra);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
