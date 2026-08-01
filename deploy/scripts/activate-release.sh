#!/usr/bin/env bash
# Atomically activate a built release via symlink (Stage 9).
# Safe defaults: does not bind :80/:443; reloads PM2 + optional Nginx include test.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
RELEASES_DIR="${SYNCPEDIA_RELEASES_DIR:-$ROOT/artifacts/releases}"
# On VPS override: SYNCPEDIA_CURRENT=/var/www/syncpedia/current
CURRENT_LINK="${SYNCPEDIA_CURRENT:-$ROOT/artifacts/current}"
SHARED_ENV="${SYNCPEDIA_SHARED_ENV:-$ROOT/.env}"

STAMP="${SYNCPEDIA_RELEASE:-${1:-}}"
if [[ -z "$STAMP" && -f "$RELEASES_DIR/latest-stamp" ]]; then
  STAMP="$(cat "$RELEASES_DIR/latest-stamp")"
fi
if [[ -z "$STAMP" ]]; then
  echo "usage: SYNCPEDIA_RELEASE=<stamp> $0" >&2
  echo "   or: $0 <stamp>" >&2
  exit 1
fi

RELEASE="$RELEASES_DIR/$STAMP"
if [[ ! -d "$RELEASE/web/.next/standalone" && ! -d "$RELEASE/dist" ]]; then
  echo "error: missing release at $RELEASE (need web/.next/standalone)" >&2
  exit 1
fi

echo "==> activate $STAMP"
echo "    release: $RELEASE"
echo "    current: $CURRENT_LINK"

# Preserve previous target for rollback
PREV=""
if [[ -L "$CURRENT_LINK" ]]; then
  PREV="$(readlink "$CURRENT_LINK" || true)"
  echo "$PREV" > "$RELEASES_DIR/previous-link"
fi

# Point .env into release if shared env exists (never commit secrets)
if [[ -f "$SHARED_ENV" ]]; then
  ln -sfn "$SHARED_ENV" "$RELEASE/.env"
fi

# Install production deps inside the release (VPS)
if [[ "${SKIP_NPM_CI:-0}" != "1" ]]; then
  echo "==> npm ci --omit=dev (release)"
  (cd "$RELEASE" && npm ci --omit=dev)
  (cd "$RELEASE" && npx prisma generate)
fi

# Atomic symlink swap (portable: no GNU mv -T)
mkdir -p "$(dirname "$CURRENT_LINK")"
ln -sfn "$RELEASE" "$CURRENT_LINK"

echo "==> health preflight (loopback APIs if already listening)"
curl -fsS "http://127.0.0.1:8790/api/health" >/dev/null 2>&1 && echo "    apps health: ok" || echo "    apps health: not up yet (ok before first pm2 start)"
curl -fsS "http://127.0.0.1:8088/healthz" >/dev/null 2>&1 && echo "    origin healthz: ok" || echo "    origin healthz: skipped"

# Ensure Next standalone can serve /_next/static (HTML without CSS looks like "images only")
if [[ -d "$RELEASE/web/.next/static" && -d "$RELEASE/web/.next/standalone" ]]; then
  echo "==> sync Next static + public into standalone"
  mkdir -p "$RELEASE/web/.next/standalone/.next" "$RELEASE/web/.next/standalone/web/.next"
  rsync -a "$RELEASE/web/.next/static/" "$RELEASE/web/.next/standalone/.next/static/"
  rsync -a "$RELEASE/web/.next/static/" "$RELEASE/web/.next/standalone/web/.next/static/"
  rsync -a "$RELEASE/web/public/" "$RELEASE/web/.next/standalone/public/" 2>/dev/null || true
fi

# PM2 from current release.
# Important: `pm2 reload` often keeps a stale cwd/script path. Always recreate
# syncpedia-web so it cannot keep serving an old /var/www/syncpedia/web build
# (missing CSS → unstyled site / "only images").
if command -v pm2 >/dev/null 2>&1; then
  echo "==> pm2 start from current release"
  (
    cd "$CURRENT_LINK"
    export SYNCPEDIA_ROOT="$CURRENT_LINK"
    pm2 delete syncpedia-web >/dev/null 2>&1 || true
    if pm2 describe syncpedia-apps >/dev/null 2>&1; then
      pm2 start ecosystem.config.cjs --only syncpedia-web --env production --update-env
      pm2 restart syncpedia-apps syncpedia-seo --update-env
    else
      pm2 start ecosystem.config.cjs --env production
    fi
    pm2 save
  )
else
  echo "    pm2 not installed — start manually from $CURRENT_LINK"
fi

# Nginx config test + reload only if nginx is present and we are allowed
if [[ "${SYNC_NGINX_RELOAD:-0}" == "1" ]] && command -v nginx >/dev/null 2>&1; then
  echo "==> nginx -t && reload"
  nginx -t
  nginx -s reload
else
  echo "    nginx reload skipped (set SYNC_NGINX_RELOAD=1 on VPS after include is wired)"
fi

echo "==> activated $STAMP"
[[ -n "$PREV" ]] && echo "    previous: $PREV (rollback: bash deploy/scripts/rollback-release.sh)"
