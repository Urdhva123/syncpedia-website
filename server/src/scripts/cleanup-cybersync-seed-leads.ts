import { getPrisma, isPrismaConfigured } from "../db/prisma.js";
import * as json from "../repositories/json-store.js";

/** Remove accidental demo/seed CyberSync rows from CRM leads. */
async function main() {
  let removed = 0;
  if (isPrismaConfigured()) {
    const res = await getPrisma().lead.deleteMany({
      where: {
        OR: [
          { type: "cybersync_register", email: { startsWith: "seed+" } },
          { type: "cybersync_register", email: { contains: "@seed.cybersync.local" } },
          { type: "cybersync_register", details: { path: ["cybersyncRef"], string_starts_with: "seed" } as any },
        ],
      },
    });
    removed = res.count;
    // Also catch any cybersync_register with seed email patterns via scan
    const leftover = await getPrisma().lead.findMany({
      where: { type: "cybersync_register" },
      select: { id: true, email: true, name: true },
    });
    const badIds = leftover
      .filter((l) => String(l.email || "").startsWith("seed+") || /seed/i.test(String(l.email || "")))
      .map((l) => l.id);
    if (badIds.length) {
      const r2 = await getPrisma().lead.deleteMany({ where: { id: { in: badIds } } });
      removed += r2.count;
    }
  } else {
    const leads = json.readJson<any[]>("leads.json", []);
    const next = leads.filter((l) => {
      if (l.type !== "cybersync_register") return true;
      const email = String(l.email || "");
      return !(email.startsWith("seed+") || email.includes("seed"));
    });
    removed = leads.length - next.length;
    json.writeJson("leads.json", next);
  }
  console.log(JSON.stringify({ removed }));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
