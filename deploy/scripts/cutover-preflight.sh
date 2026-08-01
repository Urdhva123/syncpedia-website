#!/usr/bin/env bash
# Stage 10 — local/VPS preflight before flipping public traffic.
# Does NOT change host Nginx upstreams or Cloudflare. Safe to run anytime.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
cd "$ROOT"

echo "==> Stage 10 preflight"
echo "    root: $ROOT"

echo "==> api:typecheck"
npm run api:typecheck

echo "==> ecosystem load"
node -e "const e=require('./ecosystem.config.cjs'); if(e.apps.length<2) process.exit(1); console.log(e.apps.map(a=>a.name).join(', '))"

echo "==> nginx origin conf sanity"
python3 - <<'PY'
from pathlib import Path
t = Path("deploy/nginx/syncpedia-origin.conf").read_text()
assert "listen 127.0.0.1:8088" in t
assert "listen 80" not in t and "listen 443" not in t
assert "server_name syncpedia.in www.syncpedia.in" in t
assert "server_name admin.syncpedia.in" in t
assert "server_name students.syncpedia.in" in t
assert "proxy_pass http://syncpedia_apps" in t
print("origin conf ok (syncpedia.in + admin + students)")
PY

echo "==> contract smoke (loopback)"
bash deploy/scripts/cutover-smoke.sh

echo "==> preflight complete"
echo "    Live cutover steps: see deploy/CUTOVER.md (requires explicit owner approval)."
