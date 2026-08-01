/**
 * Syncpedia PM2 process file (Stage 11 — Next + Express).
 *
 * Deploy stack: Nginx → PM2 → Cloudflare edge / Let's Encrypt on host.
 *
 * - syncpedia-web  → Next standalone (:3002; :3000 often used by other apps on the VPS)
 * - syncpedia-apps → Express Apps API (:8790)
 * - syncpedia-seo  → Express SEO API (:8787)
 *
 * Apps + SEO use fork mode with `node --import tsx` (cluster+tsx is unreliable).
 */
const path = require("node:path");

const ROOT = process.env.SYNCPEDIA_ROOT || __dirname;

const commonApi = {
  cwd: ROOT,
  script: path.join("server", "src", "index.ts"),
  interpreter: "node",
  node_args: "--import tsx",
  instances: 1,
  exec_mode: "fork",
  autorestart: true,
  max_restarts: 20,
  min_uptime: "5s",
  restart_delay: 2000,
  max_memory_restart: "512M",
  kill_timeout: 8000,
  listen_timeout: 10000,
  merge_logs: true,
  time: true,
};

module.exports = {
  apps: [
    {
      name: "syncpedia-web",
      cwd: path.join(ROOT, "web", ".next", "standalone"),
      script: "server.js",
      interpreter: "node",
      instances: 1,
      exec_mode: "fork",
      autorestart: true,
      max_restarts: 20,
      min_uptime: "5s",
      restart_delay: 2000,
      max_memory_restart: "768M",
      kill_timeout: 8000,
      merge_logs: true,
      time: true,
      env: {
        NODE_ENV: "production",
        PORT: "3002",
        HOSTNAME: "127.0.0.1",
        APPS_API_INTERNAL_URL: "http://127.0.0.1:8790",
      },
      env_production: {
        NODE_ENV: "production",
        PORT: "3002",
        HOSTNAME: "127.0.0.1",
        APPS_API_INTERNAL_URL: "http://127.0.0.1:8790",
      },
    },
    {
      ...commonApi,
      name: "syncpedia-apps",
      env: {
        NODE_ENV: "production",
        SYNCPEDIA_API_ROLE: "apps",
      },
      env_production: {
        NODE_ENV: "production",
        SYNCPEDIA_API_ROLE: "apps",
      },
    },
    {
      ...commonApi,
      name: "syncpedia-seo",
      env: {
        NODE_ENV: "production",
        SYNCPEDIA_API_ROLE: "seo",
      },
      env_production: {
        NODE_ENV: "production",
        SYNCPEDIA_API_ROLE: "seo",
      },
    },
  ],
};
