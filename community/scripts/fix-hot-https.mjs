import { readFileSync } from "fs";
import { neon } from "@neondatabase/serverless";

const env = Object.fromEntries(
  readFileSync(".env", "utf8")
    .split("\n")
    .filter((l) => l.includes("=") && !l.trim().startsWith("#"))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^"|"$/g, "")];
    }),
);

const sql = neon(env.DATABASE_URL);
const r1 = await sql`
  UPDATE hot_cache
  SET image_url = 'https://' || substring(image_url from 8)
  WHERE image_url LIKE 'http://%'
`;
const r2 = await sql`
  UPDATE hot_pins
  SET image_url = 'https://' || substring(image_url from 8)
  WHERE image_url LIKE 'http://%'
`;
const left = await sql`
  SELECT count(*)::int AS n FROM hot_cache WHERE image_url LIKE 'http://%'
`;
console.log("upgraded hot images; remaining http", left[0]);
