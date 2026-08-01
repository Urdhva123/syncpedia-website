/**
 * Detect Prisma schema drift vs last introspection snapshot.
 * Never applies migrations.
 *
 * Usage: npm run db:verify
 */
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { loadDotEnv } from "../../server/src/config/env.ts";

const ROOT = process.cwd();
const SCHEMA = path.join(ROOT, "prisma", "schema.prisma");
const CHECKSUM = path.join(ROOT, "artifacts", "database", "schema.checksum");

function hashFile(file: string): string {
  const buf = fs.readFileSync(file);
  return createHash("sha256").update(buf).digest("hex");
}

function main(): void {
  loadDotEnv();
  if (!fs.existsSync(SCHEMA)) {
    console.error("prisma/schema.prisma missing");
    process.exit(1);
  }

  const current = hashFile(SCHEMA);
  if (!fs.existsSync(CHECKSUM)) {
    fs.mkdirSync(path.dirname(CHECKSUM), { recursive: true });
    fs.writeFileSync(CHECKSUM, `${current}\n`);
    console.log(`Baseline checksum recorded: ${current.slice(0, 12)}…`);
    console.log("Re-run after db:introspect to detect drift.");
    return;
  }

  const baseline = fs.readFileSync(CHECKSUM, "utf8").trim();
  if (baseline === current) {
    console.log(`Schema checksum unchanged: ${current.slice(0, 12)}…`);
    return;
  }

  console.error("Schema checksum changed (drift detected).");
  console.error(`baseline: ${baseline.slice(0, 12)}…`);
  console.error(`current:  ${current.slice(0, 12)}…`);
  console.error("Review prisma/schema.prisma. Do not auto-apply migrations.");
  process.exit(4);
}

main();
