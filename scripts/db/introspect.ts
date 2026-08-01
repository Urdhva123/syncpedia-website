/**
 * Read-only VPS PostgreSQL introspection.
 *
 * - Requires DATABASE_URL (Postgres on VPS or tunnel)
 * - Runs `prisma db pull` (introspect only — does not migrate or push)
 * - Writes a schema summary to artifacts/database/pg-introspection.md
 * - Never runs DDL
 *
 * Usage: npm run db:introspect
 */
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { loadDotEnv } from "../../server/src/config/env.ts";

const ROOT = process.cwd();
const ARTIFACT = path.join(ROOT, "artifacts", "database", "pg-introspection.md");
const SCHEMA = path.join(ROOT, "prisma", "schema.prisma");

const EXPECTED = [
  "applications",
  "leads",
  "pageviews",
  "jobs",
  "reels",
  "purchases",
  "seo",
  "sessions",
];

function main(): void {
  loadDotEnv();
  const url = (process.env.DATABASE_URL || "").trim();
  if (!url) {
    const blocked = `# VPS PostgreSQL introspection — blocked

Generated: ${new Date().toISOString()}

## Status

**Blocked:** \`DATABASE_URL\` is not set in the environment or \`.env\`.

Stage 5 targets **PostgreSQL on the VPS** (not Neon). Safety rules forbid inventing Prisma models or running \`db push\` / \`migrate\`.

## Required next step

1. Add your VPS Postgres connection string to \`.env\`:
   \`\`\`
   DATABASE_URL=postgresql://USER:PASSWORD@HOST:5432/DATABASE
   \`\`\`
   Examples:
   - On the VPS itself: \`postgresql://syncpedia:PASS@127.0.0.1:5432/syncpedia\`
   - From your laptop via SSH tunnel: \`postgresql://syncpedia:PASS@127.0.0.1:5433/syncpedia\`
2. Prefer a **read-only** role for introspection if available.
3. Re-run: \`npm run db:introspect\`

## Expected entity tables (must already exist in Postgres)

${EXPECTED.map((t) => `- \`${t}\` (or an equivalent mapped name)`).join("\n")}

If Postgres is empty or missing these tables, keep JSON repositories active and request explicit approval before any schema/data migration.
`;
    fs.mkdirSync(path.dirname(ARTIFACT), { recursive: true });
    fs.writeFileSync(ARTIFACT, blocked);
    console.error("DATABASE_URL missing — wrote blocked report to artifacts/database/pg-introspection.md");
    process.exit(2);
  }

  console.log("Running prisma db pull (read-only introspection)…");
  const pull = spawnSync("npx", ["prisma", "db", "pull", "--schema", SCHEMA], {
    cwd: ROOT,
    env: process.env,
    encoding: "utf8",
    shell: process.platform === "win32",
  });
  if (pull.stdout) process.stdout.write(pull.stdout);
  if (pull.stderr) process.stderr.write(pull.stderr);
  if (pull.status !== 0) {
    console.error("prisma db pull failed — schema was not mutated by us; fix DATABASE_URL / network and retry.");
    process.exit(pull.status || 1);
  }

  const schemaText = fs.readFileSync(SCHEMA, "utf8");
  const models = [...schemaText.matchAll(/^model\s+(\w+)/gm)].map((m) => m[1]);
  const mapped = [...schemaText.matchAll(/@@map\("([^"]+)"\)/g)].map((m) => m[1]);
  const tablesHint = [...new Set([...models.map((m) => m.toLowerCase()), ...mapped])];

  const missing = EXPECTED.filter(
    (name) => !tablesHint.some((t) => t.includes(name) || name.includes(t)),
  );

  const report = `# VPS PostgreSQL introspection

Generated: ${new Date().toISOString()}

## Status

Introspection completed via \`prisma db pull\`. No migrations or \`db push\` were run.

## Prisma models discovered

${models.length ? models.map((m) => `- \`${m}\``).join("\n") : "_No models found (empty database)._"}

## @@map table names

${mapped.length ? mapped.map((m) => `- \`${m}\``).join("\n") : "_None / models use default names._"}

## Expected Syncpedia entities vs discovered

| Concept | Present? |
|---|---|
${EXPECTED.map((t) => `| ${t} | ${missing.includes(t) ? "**missing**" : "likely present"} |`).join("\n")}

${
  missing.length
    ? `## Action required

Postgres is missing tables for: ${missing.map((m) => `\`${m}\``).join(", ")}.

**Do not invent schema.** Keep JSON repositories active. Request explicit approval for a controlled schema/data migration.
`
    : `## Next step

Matching tables appear present. Generate client with \`npx prisma generate\`, then switch repositories one at a time behind feature flags.
`
}

## Safety

- Never run \`prisma migrate\` / \`db push\` without explicit approval.
- JSON store under \`data/private/\` remains the live write path until cutover is approved.
`;

  fs.mkdirSync(path.dirname(ARTIFACT), { recursive: true });
  fs.writeFileSync(ARTIFACT, report);
  console.log(`Wrote ${path.relative(ROOT, ARTIFACT)}`);
  if (missing.length) {
    console.error(`Missing expected entities: ${missing.join(", ")}`);
    process.exit(3);
  }
}

main();
