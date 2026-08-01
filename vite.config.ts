import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig, type Plugin } from "vite";
import { viteStaticCopy } from "vite-plugin-static-copy";
import { clientIifeDevPlugin, clientIifePlugin } from "./scripts/vite-client-iife";

const root = path.dirname(fileURLToPath(import.meta.url));
const assetUrlMap = new Map<string, string[]>();

/** Collect every HTML page while preserving nested output paths. */
function htmlInputs(): Record<string, string> {
  const inputs: Record<string, string> = {};

  const addDir = (dir: string, prefix = "") => {
    const abs = path.join(root, dir);
    if (!fs.existsSync(abs)) return;
    for (const name of fs.readdirSync(abs).sort()) {
      if (!name.endsWith(".html")) continue;
      const rel = prefix ? `${prefix}/${name}` : name;
      inputs[rel] = path.join(abs, name);
    }
  };

  addDir(".");
  addDir("blogs", "blogs");
  addDir("students", "students");
  addDir("admin", "admin");
  return inputs;
}

/**
 * Keep body markup asset URLs unchanged. Vite otherwise rewrites every local
 * img/src to a hashed /assets/* path. Classic js/assets/data trees are copied
 * into dist with stable public URLs.
 */
function stableHtmlAssets(): Plugin[] {
  return [
    {
      name: "stable-html-assets-protect",
      transformIndexHtml: {
        order: "pre",
        handler(html, ctx) {
          const id = ctx.filename || ctx.path || "page";
          const list: string[] = [];
          const next = html.replace(
            /\b(src|href|poster)=["']([^"']*assets\/[^"']+)["']/gi,
            (_full, attr: string, url: string) => {
              const i = list.length;
              list.push(url);
              return `${attr}="__SP_ASSET_${i}__"`;
            },
          ).replace(
            // Prevent Vite from emitting hashed copies of linked HTML pages into assets/.
            /\bhref=["']([^"']+\.html[^"']*)["']/gi,
            (_full, url: string) => {
              const i = list.length;
              list.push(url);
              return `href="__SP_ASSET_${i}__"`;
            },
          );
          assetUrlMap.set(id, list);
          // Also key by basename — Vite may change id between pre/post.
          assetUrlMap.set(path.basename(id), list);
          return next;
        },
      },
    },
    {
      name: "stable-html-assets-restore",
      transformIndexHtml: {
        order: "post",
        handler(html, ctx) {
          const id = ctx.filename || ctx.path || "page";
          const list = assetUrlMap.get(id) || assetUrlMap.get(path.basename(id)) || [];
          return html.replace(/__SP_ASSET_(\d+)__/g, (full, n: string) => list[Number(n)] || full);
        },
      },
    },
  ];
}

export default defineConfig({
  appType: "mpa",
  root,
  publicDir: "public",
  base: "/",
  server: {
    port: 5173,
    strictPort: true,
  },
  preview: {
    port: 4173,
    strictPort: true,
  },
  build: {
    outDir: "dist",
    emptyOutDir: true,
    sourcemap: false,
    cssCodeSplit: true,
    cssMinify: true,
    minify: "esbuild",
    modulePreload: false,
    rollupOptions: {
      input: htmlInputs(),
      output: {
        entryFileNames: "assets/[name]-[hash].js",
        chunkFileNames: "assets/[name]-[hash].js",
        assetFileNames: "assets/[name]-[hash][extname]",
      },
    },
  },
  plugins: [
    ...stableHtmlAssets(),
    viteStaticCopy({
      targets: [
        { src: "js", dest: "." },
        { src: "css", dest: "." },
        { src: "assets", dest: "." },
        { src: "data", dest: "." },
        { src: "mentors", dest: "." },
      ],
    }),
    // Must run after static-copy so compiled Batch A IIFEs replace the js/ stubs.
    clientIifePlugin(),
    clientIifeDevPlugin(),
  ],
});
