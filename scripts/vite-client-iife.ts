/**
 * Compiles selected src/client/*.ts files to classic IIFE scripts at /js/*.js
 * so existing HTML script tags and load order keep working during Stage 3.
 */
import fs from "node:fs";
import path from "node:path";
import * as esbuild from "esbuild";
import type { Plugin } from "vite";

export const BATCH_A_CLIENT = [
  "courses-data",
  "jobs-data",
  "reels-data",
  "courses-render",
  "reels-render",
  "seo",
  "safe-ui",
  // Batch B, shared UI
  "main",
  "troy",
  "tracking",
  "lead-tracker",
  // Batch C, students/payments
  "auth",
  "student-auth",
  "dashboard",
  "checkout",
  "job-apply",
  // Batch D, admin
  "admin-app",
  "admin-dashboard",
  // Stage 7
  "turnstile",
] as const;

export type ClientBundleName = (typeof BATCH_A_CLIENT)[number];

async function buildIife(root: string, name: string): Promise<string> {
  const entry = path.join(root, "src/client", `${name}.ts`);
  const result = await esbuild.build({
    absWorkingDir: root,
    entryPoints: [entry],
    bundle: true,
    write: false,
    format: "iife",
    platform: "browser",
    target: ["es2018"],
    sourcemap: false,
    logLevel: "silent",
  });
  const text = result.outputFiles?.[0]?.text;
  if (!text) throw new Error(`Failed to compile src/client/${name}.ts`);
  return text;
}

export function clientIifePlugin(names: readonly string[] = BATCH_A_CLIENT): Plugin {
  let root = process.cwd();

  return {
    name: "syncpedia-client-iife",
    apply: "build",
    enforce: "post",
    configResolved(config) {
      root = config.root;
    },
    async closeBundle() {
      const dir = path.join(root, "dist");
      for (const name of names) {
        const js = await buildIife(root, name);
        const target = path.join(dir, "js", `${name}.js`);
        fs.mkdirSync(path.dirname(target), { recursive: true });
        fs.writeFileSync(target, js);
      }
    },
  };
}

/** Dev-server middleware so /js/<batch-a>.js is compiled from TypeScript. */
export function clientIifeDevPlugin(names: readonly string[] = BATCH_A_CLIENT): Plugin {
  let root = process.cwd();
  return {
    name: "syncpedia-client-iife-dev",
    apply: "serve",
    configResolved(config) {
      root = config.root;
    },
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const url = req.url?.split("?")[0] || "";
        const match = url.match(/^\/js\/([a-z0-9-]+)\.js$/i);
        if (!match || !names.includes(match[1])) return next();
        try {
          const js = await buildIife(root, match[1]);
          res.setHeader("Content-Type", "application/javascript; charset=utf-8");
          res.setHeader("Cache-Control", "no-store");
          res.end(js);
        } catch (err) {
          next(err as Error);
        }
      });
    },
  };
}
