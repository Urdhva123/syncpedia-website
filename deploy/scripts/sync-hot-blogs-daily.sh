#!/usr/bin/env bash
# Install / refresh daily Hot → blogs SEO sync on the VPS.
# Runs every day at 06:15 IST (00:45 UTC).
set -euo pipefail

CRON_SECRET="${CRON_SECRET:-${SYNC_CRON_SECRET:-}}"
SITE_URL="${SITE_URL:-https://www.syncpedia.in}"
APP_URL="${APP_URL:-https://app.syncpedia.in}"

echo "==> Refresh Hot cache on app"
curl -fsS -m 240 "${APP_URL}/api/public/cron/refresh-hot" >/dev/null || true

echo "==> Sync 10 Hot stories into marketing blogs"
if [ -n "$CRON_SECRET" ]; then
  curl -fsS -m 120 -H "Authorization: Bearer ${CRON_SECRET}" \
    "${SITE_URL}/api/cron/sync-hot-blogs?limit=10"
else
  curl -fsS -m 120 "${SITE_URL}/api/cron/sync-hot-blogs?limit=10"
fi
echo
echo "==> Done"
