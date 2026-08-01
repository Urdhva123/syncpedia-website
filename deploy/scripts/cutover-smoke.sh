#!/usr/bin/env bash
# Stage 10 — API / origin contract smoke (customer-safe; no secrets printed).
# Usage:
#   APPS_BASE=http://127.0.0.1:8790 ORIGIN_BASE=http://127.0.0.1:8088 bash deploy/scripts/cutover-smoke.sh
set -euo pipefail

APPS_BASE="${APPS_BASE:-http://127.0.0.1:8790}"
SEO_BASE="${SEO_BASE:-http://127.0.0.1:8787}"
ORIGIN_BASE="${ORIGIN_BASE:-}"
ORIGIN_HDR="${CUTOVER_ORIGIN_HEADER:-http://127.0.0.1:5500}"

pass=0
fail=0

check() {
  local name="$1"
  local ok="$2"
  if [[ "$ok" == "1" ]]; then
    echo "PASS  $name"
    pass=$((pass + 1))
  else
    echo "FAIL  $name"
    fail=$((fail + 1))
  fi
}

json_field() {
  local json="$1" key="$2"
  python3 -c 'import json,sys
d=json.loads(sys.argv[1]); v=d.get(sys.argv[2])
if v is True: print("true")
elif v is False: print("false")
elif v is None: print("")
else: print(v)' "$json" "$key" 2>/dev/null || true
}

echo "==> cutover smoke"
echo "    apps:   $APPS_BASE"
echo "    seo:    $SEO_BASE"
[[ -n "$ORIGIN_BASE" ]] && echo "    origin: $ORIGIN_BASE"

health="$(curl -fsS -H "Origin: $ORIGIN_HDR" "$APPS_BASE/api/health" || true)"
check "apps /api/health" "$([[ "$(json_field "$health" ok)" == "true" ]] && echo 1 || echo 0)"

jobs="$(curl -fsS -H "Origin: $ORIGIN_HDR" "$APPS_BASE/api/jobs" || true)"
jobs_ok=0
printf '%s' "$jobs" | grep -q '"jobs"' && jobs_ok=1
check "apps /api/jobs" "$jobs_ok"

reels="$(curl -fsS -H "Origin: $ORIGIN_HDR" "$APPS_BASE/api/reels" || true)"
reels_ok=0
printf '%s' "$reels" | grep -q '"reels"' && reels_ok=1
check "apps /api/reels" "$reels_ok"

cfg="$(curl -fsS -H "Origin: $ORIGIN_HDR" "$APPS_BASE/api/admin/auth-config" || true)"
check "apps /api/admin/auth-config" "$([[ -n "$(json_field "$cfg" googleClientId)" || "$(json_field "$cfg" ok)" == "true" ]] && echo 1 || echo 0)"

ts="$(curl -fsS -H "Origin: $ORIGIN_HDR" "$APPS_BASE/api/turnstile/config" || true)"
check "apps /api/turnstile/config" "$([[ "$(json_field "$ts" ok)" == "true" ]] && echo 1 || echo 0)"

pv="$(curl -fsS -H "Origin: $ORIGIN_HDR" -H "Content-Type: application/json" \
  -d '{"type":"pageview","page":"/cutover-smoke"}' "$APPS_BASE/api/leads" || true)"
check "apps POST /api/leads pageview" "$([[ "$(json_field "$pv" ok)" == "true" ]] && echo 1 || echo 0)"

gone="$(curl -sS -o /tmp/syncpedia-cutover-gone.json -w "%{http_code}" -H "Origin: $ORIGIN_HDR" \
  -H "Content-Type: application/json" -d '{}' "$APPS_BASE/api/admin/login" || true)"
check "apps POST /api/admin/login → 410" "$([[ "$gone" == "410" ]] && echo 1 || echo 0)"

seo="$(curl -fsS "$SEO_BASE/api/seo/health" 2>/dev/null || curl -fsS "$SEO_BASE/api/seo" 2>/dev/null || true)"
if [[ -n "$seo" ]]; then
  check "seo API reachable" 1
else
  echo "SKIP  seo API (not listening — ok if role=apps only)"
fi

if [[ -n "$ORIGIN_BASE" ]]; then
  hz="$(curl -fsS "$ORIGIN_BASE/healthz" || true)"
  check "origin /healthz" "$([[ "$hz" == *"ok"* ]] && echo 1 || echo 0)"
  html="$(curl -sS -o /dev/null -w "%{http_code}" "$ORIGIN_BASE/" || true)"
  check "origin / → 200" "$([[ "$html" == "200" ]] && echo 1 || echo 0)"
fi

echo "==> result: $pass passed, $fail failed"
[[ "$fail" -eq 0 ]]
