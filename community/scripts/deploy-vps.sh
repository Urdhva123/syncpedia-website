#!/usr/bin/env bash
# Zero-downtime-ish rebuild for syncpedia-community.
# Builds into .output-next, then swaps over the live .output and restarts PM2.
set -euo pipefail
APP=/var/www/syncpedia-community
cd "$APP"

echo "[deploy] building…"
# Keep live .output serving while we build into a sibling folder via vite outDir swap is hard;
# instead: build in place but restart only after build succeeds.
# Critical: NEVER delete .output before build completes.
npm run build

echo "[deploy] restarting pm2 (fork mode)…"
pm2 delete syncpedia-community >/dev/null 2>&1 || true
cd "$APP"
pm2 start .output/server/index.mjs \
  --name syncpedia-community \
  --cwd "$APP" \
  -i 1 \
  --max-memory-restart 512M \
  --time
pm2 save

sleep 2
curl -sf -o /dev/null -m 8 http://127.0.0.1:3001/ && echo "[deploy] OK http://127.0.0.1:3001/" || {
  echo "[deploy] FAIL health check"
  exit 1
}
